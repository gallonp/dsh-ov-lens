/**
 * Passive OV telemetry collector + watermark-based incremental historical backfill.
 * Zero blocking on the normal Agent chat path; zero LLM calls.
 */

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

import {
  classifyUri,
  estimateTokens,
  extractVikingUris,
  parseOvCliCommand,
  parseOvContextMessage,
  parseOvMcpCall,
} from './uri-cluster.mjs';
import { readLocalHookDiagnostics } from './ov-client.mjs';

const CACHE_VERSION = 1;
const MAX_BACKFILL_SESSIONS = 250;
const MAX_EVENTS_PER_SESSION = 300;
const DAY_MS = 86_400_000;

function cacheFilePath() {
  const dshHome = process.env.DSH_HOME || join(homedir(), '.dsh');
  return join(dshHome, 'cache', 'ov-observatory-v1.json');
}

function emptySessionSummary(header) {
  return {
    id: String(header?.id || ''),
    title: '',
    cwd: String(header?.cwd || ''),
    origin: String(header?.origin || 'root'),
    createdAt: Number(header?.createdAt) || Date.now(),
    lastEventAt: Number(header?.createdAt) || 0,
    lastSeq: -1,
    totalInputTokens: 0,
    triggeredInputTokens: 0,
    ovInjectedTokens: 0,
    ovToolTokens: 0,
    /** Individual OV events for accurate range filtering + timeline + latency percentiles */
    events: [],
  };
}

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Math.round(sorted[idx]);
}

function startOfRangeMs(range) {
  const now = new Date();
  if (range === 'today') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    return start.getTime();
  }
  if (range === '30d') return Date.now() - 30 * DAY_MS;
  return Date.now() - 7 * DAY_MS;
}

function textFromContentBlocks(blocks) {
  if (!Array.isArray(blocks)) return '';
  let out = '';
  for (const b of blocks) {
    if (b && b.type === 'text' && typeof b.text === 'string') {
      out += (out ? '\n' : '') + b.text;
    }
  }
  return out;
}

export function createTelemetryStore(ctx) {
  /** @type {Map<string, ReturnType<typeof emptySessionSummary>>} */
  const sessions = new Map();
  /** Live in-flight tool call timings measured by tools/execute */
  const liveTimings = new Map();
  /** Pending tool/call events per session awaiting matching tool/result */
  const pendingCalls = new Map();

  let dirty = false;
  let flushTimer = null;
  let backfillPromise = null;
  let backfillState = { running: false, scanned: 0, total: 0, completedAt: 0 };

  function loadCache() {
    const path = cacheFilePath();
    if (!existsSync(path)) return;
    try {
      const raw = JSON.parse(readFileSync(path, 'utf8'));
      if (raw?.version !== CACHE_VERSION || !raw.sessions || typeof raw.sessions !== 'object') return;
      for (const [id, rec] of Object.entries(raw.sessions)) {
        if (rec && typeof rec === 'object' && rec.id) {
          sessions.set(id, {
            ...emptySessionSummary(rec),
            ...rec,
            events: Array.isArray(rec.events) ? rec.events : [],
          });
        }
      }
    } catch { /* ignore corrupt cache */ }
  }

  function scheduleFlush() {
    dirty = true;
    if (flushTimer) return;
    flushTimer = setTimeout(() => {
      flushTimer = null;
      flushCache();
    }, 5000);
    flushTimer.unref?.();
  }

  function flushCache() {
    if (!dirty) return;
    dirty = false;
    const path = cacheFilePath();
    try {
      mkdirSync(dirname(path), { recursive: true });
      const cutoff = Date.now() - 35 * DAY_MS;
      const obj = {};
      for (const [id, rec] of sessions.entries()) {
        if ((rec.lastEventAt || rec.createdAt) >= cutoff) {
          obj[id] = rec;
        }
      }
      const tmp = `${path}.${process.pid}.tmp`;
      writeFileSync(tmp, JSON.stringify({ version: CACHE_VERSION, savedAt: Date.now(), sessions: obj }));
      renameSync(tmp, path);
    } catch { /* best-effort cache */ }
  }

  function pushEvent(summary, ev) {
    summary.events.push(ev);
    if (summary.events.length > MAX_EVENTS_PER_SESSION) {
      summary.events.splice(0, summary.events.length - MAX_EVENTS_PER_SESSION);
    }
  }

  /**
   * Fold one DSH SessionEvent into a session summary (pure, fast, non-throwing).
   */
  function foldEvent(summary, event, pendingMap) {
    if (!event || typeof event !== 'object') return;
    const seq = Number(event.seq);
    if (Number.isFinite(seq) && seq <= summary.lastSeq) return;
    if (Number.isFinite(seq)) summary.lastSeq = seq;

    const ts = Number(event.time) || Date.now();
    if (ts > summary.lastEventAt) summary.lastEventAt = ts;

    if (event.type === 'session/title' && event.data?.title) {
      summary.title = String(event.data.title);
      return;
    }

    if (event.type === 'user/message') {
      const parsed = parseOvContextMessage(event.data);
      if (!parsed || parsed.kind === 'notice') return;
      summary.ovInjectedTokens += parsed.estTokens;
      pushEvent(summary, {
        seq,
        ts,
        channel: 'recall',
        op: parsed.kind === 'session_start' ? 'session_start' : 'auto_recall',
        opCategory: 'recall',
        durationMs: null,
        ok: true,
        tokens: parsed.estTokens,
        chars: parsed.charCount,
        uris: parsed.memories.map((m) => m.uri),
        scores: parsed.memories.map((m) => m.score).filter((s) => typeof s === 'number' && Number.isFinite(s)),
        commandPreview: '',
      });
      return;
    }

    if (event.type === 'tool/call') {
      const name = String(event.data?.name || '');
      const callId = String(event.data?.callId || '');
      const rawArgs = event.data?.arguments || '';
      let parsed = null;
      let commandPreview = '';

      if (name === 'bash' || name === 'pwsh') {
        let cmd = '';
        if (typeof rawArgs === 'string') {
          if (rawArgs.includes('ov ')) {
            try {
              const obj = JSON.parse(rawArgs);
              cmd = String(obj?.command || '');
            } catch {
              cmd = rawArgs;
            }
          }
        } else if (rawArgs && typeof rawArgs === 'object') {
          cmd = String(rawArgs.command || '');
        }
        if (cmd) {
          parsed = parseOvCliCommand(cmd);
          if (parsed) commandPreview = cmd.replace(/\s+/g, ' ').trim().slice(0, 140);
        }
      } else if (name.startsWith('mcp__openviking__')) {
        parsed = parseOvMcpCall(name, rawArgs);
        if (parsed) commandPreview = `${name}(${String(rawArgs).slice(0, 100)})`;
      }

      if (parsed && callId) {
        pendingMap.set(callId, { ...parsed, callTs: ts, seq, commandPreview });
        if (pendingMap.size > 100) {
          const oldest = pendingMap.keys().next().value;
          if (oldest) pendingMap.delete(oldest);
        }
      }
      return;
    }

    if (event.type === 'tool/result') {
      const callId = String(event.data?.message?.toolCallId || event.data?.message?.source?.callId || '');
      if (!callId) return;
      const call = pendingMap.get(callId);
      if (!call) return;
      pendingMap.delete(callId);

      const liveMs = liveTimings.get(callId);
      if (liveMs !== undefined) liveTimings.delete(callId);
      const durationMs = liveMs !== undefined
        ? liveMs
        : Math.max(1, Math.min(600_000, ts - call.callTs));

      const resultText = textFromContentBlocks(event.data?.message?.content);
      const estTok = estimateTokens(resultText);
      const isError = Boolean(event.data?.error || event.data?.message?.isError);

      // Also extract URIs from search/list outputs if none in command args
      const uris = call.uris.length ? call.uris : extractVikingUris(resultText).slice(0, 15);
      summary.ovToolTokens += estTok;

      pushEvent(summary, {
        seq,
        ts,
        channel: call.channel,
        op: call.subcommand,
        opCategory: call.opCategory,
        durationMs: Math.round(durationMs),
        ok: !isError,
        tokens: estTok,
        chars: resultText.length,
        uris,
        scores: [],
        commandPreview: call.commandPreview,
      });
      return;
    }

    if (event.type === 'assistant/message') {
      const inputTokens = Number(event.data?.usage?.inputTokens) || 0;
      if (inputTokens > 0) {
        summary.totalInputTokens += inputTokens;
        if (summary.events.length > 0) {
          summary.triggeredInputTokens += inputTokens;
        }
      }
    }
  }

  /**
   * Record live wall-clock duration from tools/execute waterfall (<0.1ms).
   */
  function recordLiveTiming(callId, durationMs) {
    if (!callId) return;
    liveTimings.set(String(callId), Math.round(durationMs));
    if (liveTimings.size > 500) {
      const oldest = liveTimings.keys().next().value;
      if (oldest) liveTimings.delete(oldest);
    }
  }

  /**
   * Handle a real-time session/event notification (O(1), non-blocking).
   */
  function onSessionEvent(session, event) {
    try {
      const id = String(session?.id || '');
      if (!id) return;
      let summary = sessions.get(id);
      if (!summary) {
        summary = emptySessionSummary(session.header || { id });
        sessions.set(id, summary);
      }
      let pMap = pendingCalls.get(id);
      if (!pMap) {
        pMap = new Map();
        pendingCalls.set(id, pMap);
      }
      foldEvent(summary, event, pMap);
      scheduleFlush();
    } catch { /* telemetry must never throw into host loop */ }
  }

  /**
   * Incrementally backfill recent sessions via ctx.sessionQuery (bounded concurrency = 4).
   */
  async function ensureBackfill({ force = false } = {}) {
    if (backfillPromise) return backfillPromise;
    if (!force && backfillState.completedAt && Date.now() - backfillState.completedAt < 20_000) {
      return backfillState;
    }
    const sq = ctx.get('sessionQuery');
    if (!sq) return backfillState;

    backfillPromise = (async () => {
      backfillState = { running: true, scanned: 0, total: 0, completedAt: backfillState.completedAt };
      try {
        const allRecords = await sq.listSessions();
        const cutoff = Date.now() - 32 * DAY_MS;
        const recent = allRecords
          .filter((r) => (r?.header?.createdAt || 0) >= cutoff || r?.live)
          .slice(0, MAX_BACKFILL_SESSIONS);

        backfillState.total = recent.length;

        // Fetch titles in batch
        const idsToTitle = recent
          .filter((r) => !sessions.get(String(r.header.id))?.title)
          .map((r) => r.header.id);
        if (idsToTitle.length && typeof sq.readTitleSnapshots === 'function') {
          try {
            const titleResults = await sq.readTitleSnapshots(idsToTitle);
            for (const item of titleResults) {
              if (item?.status === 'fulfilled' && item.value?.title?.title) {
                const sid = String(item.sessionId);
                let s = sessions.get(sid);
                if (!s) {
                  s = emptySessionSummary(item.value.session);
                  sessions.set(sid, s);
                }
                s.title = item.value.title.title;
              }
            }
          } catch { /* titles are best-effort */ }
        }

        // Bounded concurrency scan
        let cursor = 0;
        const worker = async () => {
          while (cursor < recent.length) {
            const rec = recent[cursor++];
            const sid = String(rec.header.id);
            try {
              const snap = await sq.readSession(rec.header.id);
              let summary = sessions.get(sid);
              if (!summary) {
                summary = emptySessionSummary(snap.session || rec.header);
                sessions.set(sid, summary);
              }
              const events = Array.isArray(snap.events) ? snap.events : [];
              const lastEvSeq = events.length ? Number(events[events.length - 1].seq) : -1;
              if (lastEvSeq > summary.lastSeq) {
                let pMap = pendingCalls.get(sid);
                if (!pMap) {
                  pMap = new Map();
                  pendingCalls.set(sid, pMap);
                }
                for (const ev of events) {
                  foldEvent(summary, ev, pMap);
                }
                dirty = true;
              }
            } catch { /* skip corrupt/unreadable session */ }
            backfillState.scanned++;
          }
        };

        await Promise.all([worker(), worker(), worker(), worker()]);
        flushCache();
      } catch { /* ignore backfill error */ } finally {
        backfillState = {
          running: false,
          scanned: backfillState.scanned,
          total: backfillState.total,
          completedAt: Date.now(),
        };
        backfillPromise = null;
      }
      return backfillState;
    })();

    return backfillPromise;
  }

  /**
   * Compute Tab 1 Ops Summary for range: 'today' | '7d' | '30d'.
   */
  function getOpsSummary(range = 'today') {
    const startMs = startOfRangeMs(range);
    let totalCalls = 0;
    let recallCalls = 0;
    let cliCalls = 0;
    let mcpCalls = 0;
    let errorCalls = 0;
    let totalOvTokens = 0;
    let totalSessionInputTokens = 0;
    let activeSessionsCount = 0;
    let rootSessionsCount = 0;
    let subagentSessionsCount = 0;
    let totalSessionsInRange = 0;

    const allLatencies = [];
    const opLatencies = {
      search: [],
      read: [],
      list: [],
      write: [],
      other: [],
    };

    // Hourly buckets (24) for 'today', else daily buckets
    const isToday = range === 'today';
    const dayCount = range === '30d' ? 30 : 7;
    const buckets = [];
    if (isToday) {
      for (let h = 0; h < 24; h++) {
        buckets.push({
          label: `${String(h).padStart(2, '0')}:00`,
          recall: 0,
          cli: 0,
          mcp: 0,
          errors: 0,
          latencies: [],
        });
      }
    } else {
      const todayStart = startOfRangeMs('today');
      for (let d = dayCount - 1; d >= 0; d--) {
        const dt = new Date(todayStart - d * DAY_MS);
        buckets.push({
          label: `${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`,
          dayStart: todayStart - d * DAY_MS,
          recall: 0,
          cli: 0,
          mcp: 0,
          errors: 0,
          latencies: [],
        });
      }
    }

    const sessionRows = [];

    for (const s of sessions.values()) {
      const touchedInRange = (s.lastEventAt || s.createdAt) >= startMs;
      if (touchedInRange) totalSessionsInRange++;

      const rangeEvents = s.events.filter((e) => e.ts >= startMs);
      if (!rangeEvents.length) continue;

      activeSessionsCount++;
      if (s.origin === 'subagent') subagentSessionsCount++;
      else rootSessionsCount++;

      let sRecall = 0;
      let sCli = 0;
      let sMcp = 0;
      let sErrors = 0;
      let sTokens = 0;
      const sLat = [];

      for (const e of rangeEvents) {
        totalCalls++;
        sTokens += e.tokens || 0;
        totalOvTokens += e.tokens || 0;
        if (!e.ok) {
          errorCalls++;
          sErrors++;
        }
        if (e.channel === 'recall') {
          recallCalls++;
          sRecall++;
        } else if (e.channel === 'cli') {
          cliCalls++;
          sCli++;
        } else if (e.channel === 'mcp') {
          mcpCalls++;
          sMcp++;
        }

        if (typeof e.durationMs === 'number' && e.durationMs > 0) {
          allLatencies.push(e.durationMs);
          sLat.push(e.durationMs);
          const bucketArr = opLatencies[e.opCategory] || opLatencies.other;
          bucketArr.push(e.durationMs);
        }

        // Trend bucket
        let b = null;
        if (isToday) {
          const h = new Date(e.ts).getHours();
          b = buckets[h];
        } else {
          const idx = Math.floor((e.ts - buckets[0].dayStart) / DAY_MS);
          if (idx >= 0 && idx < buckets.length) b = buckets[idx];
        }
        if (b) {
          if (e.channel === 'recall') b.recall++;
          else if (e.channel === 'cli') b.cli++;
          else b.mcp++;
          if (!e.ok) b.errors++;
          if (typeof e.durationMs === 'number' && e.durationMs > 0) b.latencies.push(e.durationMs);
        }
      }

      if (s.triggeredInputTokens > 0) {
        totalSessionInputTokens += s.triggeredInputTokens;
      }
      const sharePct = s.triggeredInputTokens > 0
        ? Math.min(100, Number(((sTokens / s.triggeredInputTokens) * 100).toFixed(1)))
        : null;
      const avgLat = sLat.length ? Math.round(sLat.reduce((a, b) => a + b, 0) / sLat.length) : null;

      sessionRows.push({
        id: s.id,
        title: s.title || `Session ${s.id.slice(0, 8)}`,
        origin: s.origin,
        total: rangeEvents.length,
        recall: sRecall,
        cli: sCli,
        mcp: sMcp,
        errors: sErrors,
        avgLatencyMs: avgLat,
        ovTokens: sTokens,
        contextSharePct: sharePct,
        lastEventAt: rangeEvents[rangeEvents.length - 1].ts,
      });
    }

    allLatencies.sort((a, b) => a - b);
    const p50Ms = percentile(allLatencies, 50);
    const p95Ms = percentile(allLatencies, 95);
    const maxMs = allLatencies.length ? Math.round(allLatencies[allLatencies.length - 1]) : 0;

    const opBreakdown = [
      { key: 'search', label: 'ov find / search / grep' },
      { key: 'read', label: 'ov read / abstract / overview' },
      { key: 'list', label: 'ov ls / tree / stat' },
      { key: 'write', label: 'ov write / add-resource' },
      { key: 'other', label: '其他 OV 命令 / MCP' },
    ].map(({ key, label }) => {
      const arr = opLatencies[key].slice().sort((a, b) => a - b);
      return {
        key,
        label,
        count: arr.length,
        p50Ms: percentile(arr, 50),
        p95Ms: percentile(arr, 95),
        maxMs: arr.length ? Math.round(arr[arr.length - 1]) : 0,
      };
    }).filter((row) => row.count > 0 || ['search', 'read', 'list'].includes(row.key));

    const trend = buckets.map((b) => {
      const sorted = b.latencies.slice().sort((a, b2) => a - b2);
      return {
        label: b.label,
        recall: b.recall,
        cli: b.cli,
        mcp: b.mcp,
        errors: b.errors,
        p95Ms: sorted.length ? percentile(sorted, 95) : null,
      };
    });

    sessionRows.sort((a, b) => b.total - a.total || b.lastEventAt - a.lastEventAt);

    const avgContextSharePct = totalSessionInputTokens > 0
      ? Math.min(100, Number(((totalOvTokens / totalSessionInputTokens) * 100).toFixed(1)))
      : null;

    return {
      range,
      backfill: { ...backfillState },
      kpi: {
        totalCalls,
        recallCalls,
        cliCalls,
        mcpCalls,
        errorCalls,
        successRatePct: totalCalls > 0 ? Number((((totalCalls - errorCalls) / totalCalls) * 100).toFixed(1)) : 100,
        p50Ms,
        p95Ms,
        maxMs,
        measuredCount: allLatencies.length,
        totalOvTokens,
        avgContextSharePct,
        activeSessionsCount,
        rootSessionsCount,
        subagentSessionsCount,
        totalSessionsInRange,
      },
      trend,
      opBreakdown,
      topSessions: sessionRows.slice(0, 8),
      totalActiveSessions: sessionRows.length,
    };
  }

  /**
   * Compute Tab 2 Resource Clusters (deterministic L1/L2 aggregation + drill-down Top URIs).
   */
  function getResourceClusters(range = '7d', channelFilter = 'all') {
    const startMs = startOfRangeMs(range);
    const l1Map = new Map();
    const l2Map = new Map();
    let totalReads = 0;

    for (const s of sessions.values()) {
      for (const e of s.events) {
        if (e.ts < startMs) continue;
        if (channelFilter === 'recall' && e.channel !== 'recall') continue;
        if (channelFilter === 'cli' && e.channel === 'recall') continue;
        if (!Array.isArray(e.uris) || !e.uris.length) continue;

        const perUriTokens = Math.round((e.tokens || 0) / e.uris.length);
        for (let i = 0; i < e.uris.length; i++) {
          const uri = e.uris[i];
          const score = Array.isArray(e.scores) && typeof e.scores[i] === 'number' ? e.scores[i] : null;
          const cls = classifyUri(uri);
          totalReads++;

          // L1
          let l1 = l1Map.get(cls.l1Key);
          if (!l1) {
            l1 = { key: cls.l1Key, label: cls.l1Label, count: 0, recall: 0, cli: 0, tokens: 0 };
            l1Map.set(cls.l1Key, l1);
          }
          l1.count++;
          l1.tokens += perUriTokens;
          if (e.channel === 'recall') l1.recall++;
          else l1.cli++;

          // L2
          let l2 = l2Map.get(cls.l2Key);
          if (!l2) {
            l2 = {
              key: cls.l2Key,
              label: cls.l2Label,
              l1Key: cls.l1Key,
              l1Label: cls.l1Label,
              count: 0,
              recall: 0,
              cli: 0,
              tokens: 0,
              sessions: new Set(),
              scoreSum: 0,
              scoreCount: 0,
              uriStats: new Map(),
            };
            l2Map.set(cls.l2Key, l2);
          }
          l2.count++;
          l2.tokens += perUriTokens;
          l2.sessions.add(s.id);
          if (e.channel === 'recall') l2.recall++;
          else l2.cli++;
          if (score !== null) {
            l2.scoreSum += score;
            l2.scoreCount++;
          }

          let uStat = l2.uriStats.get(uri);
          if (!uStat) {
            uStat = { uri, name: uri.split('/').pop() || uri, count: 0, recall: 0, cli: 0, scoreSum: 0, scoreCount: 0 };
            l2.uriStats.set(uri, uStat);
          }
          uStat.count++;
          if (e.channel === 'recall') uStat.recall++;
          else uStat.cli++;
          if (score !== null) {
            uStat.scoreSum += score;
            uStat.scoreCount++;
          }
        }
      }
    }

    const l1 = [...l1Map.values()]
      .sort((a, b) => b.count - a.count)
      .map((item) => ({
        ...item,
        pct: totalReads > 0 ? Math.round((item.count / totalReads) * 100) : 0,
      }));

    const l2 = [...l2Map.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 16)
      .map((item) => ({
        key: item.key,
        label: item.label,
        l1Key: item.l1Key,
        l1Label: item.l1Label,
        count: item.count,
        recall: item.recall,
        cli: item.cli,
        recallPct: item.count > 0 ? Math.round((item.recall / item.count) * 100) : 0,
        tokens: item.tokens,
        sessionCount: item.sessions.size,
        avgScore: item.scoreCount > 0 ? Number((item.scoreSum / item.scoreCount).toFixed(2)) : null,
        topUris: [...item.uriStats.values()]
          .sort((a, b) => b.count - a.count)
          .slice(0, 10)
          .map((u) => ({
            uri: u.uri,
            name: u.name,
            count: u.count,
            recall: u.recall,
            cli: u.cli,
            avgScore: u.scoreCount > 0 ? Number((u.scoreSum / u.scoreCount).toFixed(2)) : null,
          })),
      }));

    return {
      range,
      channel: channelFilter,
      totalReads,
      l1,
      l2,
      backfill: { ...backfillState },
    };
  }

  /**
   * Return 7d read count map per URI (and same-cluster related URIs) for Tab 3 VFS Explorer.
   */
  function getUriHeat(targetUri) {
    const startMs = Date.now() - 7 * DAY_MS;
    const targetCls = classifyUri(targetUri);
    let total = 0;
    let recall = 0;
    let cli = 0;
    const siblingCounts = new Map();

    for (const s of sessions.values()) {
      for (const e of s.events) {
        if (e.ts < startMs || !Array.isArray(e.uris)) continue;
        for (const u of e.uris) {
          if (u === targetUri) {
            total++;
            if (e.channel === 'recall') recall++;
            else cli++;
          } else if (classifyUri(u).l2Key === targetCls.l2Key) {
            siblingCounts.set(u, (siblingCounts.get(u) || 0) + 1);
          }
        }
      }
    }

    const related = [...siblingCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([uri, count]) => ({ uri, name: uri.split('/').pop() || uri, count }));

    return { uri: targetUri, cluster: targetCls.l2Label, reads7d: total, recall7d: recall, cli7d: cli, related };
  }

  /**
   * Return 7d read count dictionary for a list of URIs (for directory tree heat badges).
   */
  function getBatchUriHeat(uris) {
    const startMs = Date.now() - 7 * DAY_MS;
    const set = new Set(uris);
    const counts = {};
    for (const s of sessions.values()) {
      for (const e of s.events) {
        if (e.ts < startMs || !Array.isArray(e.uris)) continue;
        for (const u of e.uris) {
          if (set.has(u)) counts[u] = (counts[u] || 0) + 1;
        }
      }
    }
    return counts;
  }

  /**
   * Compute Tab 4 Sessions List merged with local ~/.openviking/hook-state/dsh/*.json.
   */
  function getSessionsDiagnostics(range = 'today') {
    const startMs = startOfRangeMs(range);
    const localDiag = readLocalHookDiagnostics();
    const rows = [];

    for (const s of sessions.values()) {
      const rangeEvents = s.events.filter((e) => e.ts >= startMs);
      const hook = localDiag.bySessionId.get(s.id) || null;
      if (!rangeEvents.length && (!hook || (hook.promptAt < startMs && hook.lastSessionStartAt < startMs))) {
        continue;
      }
      let recall = 0;
      let cli = 0;
      let mcp = 0;
      let errors = 0;
      let ovTokens = 0;
      const lats = [];
      for (const e of rangeEvents) {
        if (e.channel === 'recall') recall++;
        else if (e.channel === 'cli') cli++;
        else mcp++;
        if (!e.ok) errors++;
        ovTokens += e.tokens || 0;
        if (typeof e.durationMs === 'number' && e.durationMs > 0) lats.push(e.durationMs);
      }
      const avgLatencyMs = lats.length ? Math.round(lats.reduce((a, b) => a + b, 0) / lats.length) : null;
      const contextSharePct = s.triggeredInputTokens > 0
        ? Math.min(100, Number(((ovTokens / s.triggeredInputTokens) * 100).toFixed(1)))
        : null;

      rows.push({
        id: s.id,
        title: s.title || `Session ${s.id.slice(0, 8)}`,
        cwd: s.cwd,
        origin: s.origin,
        totalCalls: rangeEvents.length,
        recall,
        cli,
        mcp,
        errors,
        avgLatencyMs,
        ovTokens,
        contextSharePct,
        lastEventAt: rangeEvents.length ? rangeEvents[rangeEvents.length - 1].ts : (hook?.promptAt || s.createdAt),
        hookState: hook,
      });
    }

    rows.sort((a, b) => b.lastEventAt - a.lastEventAt);

    return {
      range,
      sessions: rows,
      local: {
        hookStateCount: localDiag.hookStateCount,
        pendingCount: localDiag.pendingCount,
        pendingLatestAt: localDiag.pendingLatestAt,
      },
      backfill: { ...backfillState },
    };
  }

  /**
   * Per-session OV timeline for Tab 4 right drawer.
   */
  function getSessionTimeline(sessionId) {
    const s = sessions.get(String(sessionId));
    const localDiag = readLocalHookDiagnostics();
    const hook = localDiag.bySessionId.get(String(sessionId)) || null;
    if (!s) {
      return { id: String(sessionId), title: '', found: false, hookState: hook, timeline: [] };
    }

    const timeline = s.events.slice(-40).reverse().map((e) => {
      // Group URIs by L2 cluster for compact high-level timeline display
      const clusterCounts = new Map();
      for (const u of (e.uris || [])) {
        const cls = classifyUri(u);
        const shortLabel = cls.l2Label.split('/').pop().trim();
        clusterCounts.set(shortLabel, (clusterCounts.get(shortLabel) || 0) + 1);
      }
      const clusters = [...clusterCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([label, count]) => ({ label, count }));
      const topScore = Array.isArray(e.scores) && e.scores.length
        ? Number(Math.max(...e.scores).toFixed(2))
        : null;
      return {
        seq: e.seq,
        ts: e.ts,
        channel: e.channel,
        op: e.op,
        durationMs: e.durationMs,
        ok: e.ok,
        tokens: e.tokens,
        uriCount: (e.uris || []).length,
        clusters,
        topScore,
        commandPreview: e.commandPreview || '',
        sampleUri: (e.uris || [])[0] || '',
      };
    });

    return {
      id: s.id,
      title: s.title || `Session ${s.id.slice(0, 8)}`,
      origin: s.origin,
      cwd: s.cwd,
      found: true,
      hookState: hook,
      timeline,
    };
  }

  loadCache();

  return {
    recordLiveTiming,
    onSessionEvent,
    ensureBackfill,
    getOpsSummary,
    getResourceClusters,
    getUriHeat,
    getBatchUriHeat,
    getSessionsDiagnostics,
    getSessionTimeline,
    dispose() {
      if (flushTimer) {
        clearTimeout(flushTimer);
        flushTimer = null;
      }
      flushCache();
    },
  };
}
