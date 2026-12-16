/**
 * dsh-ov-observatory — Host plugin
 *
 * Strictly read-only OpenViking Observatory:
 * - Passive non-blocking telemetry hooks (`tools/execute` + `session/event`)
 * - Incremental watermark-cached historical backfill via `ctx.sessionQuery`
 * - Carrier-neutral authenticated read-only Fetch routes via `ctx.connection.fetch`
 *   (works identically in Electron Desktop IPC bridge and browser HTTP Web GUI)
 */

import { createOvClient, parseObserverSummary, readLocalHookDiagnostics } from './lib/ov-client.mjs';
import { createTelemetryStore } from './lib/telemetry.mjs';
import { normalizeVikingUri, parseOvCliCommand } from './lib/uri-cluster.mjs';

export const name = 'ov-observatory';
export const inject = ['connection'];

function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'referrer-policy': 'no-referrer',
    },
  });
}

function parseReqUrl(request) {
  try {
    return new URL(request.url, 'http://localhost');
  } catch {
    return null;
  }
}

export function apply(ctx, config = {}) {
  const ov = createOvClient(config);
  const telemetry = createTelemetryStore(ctx);

  // 1. Passive tool execution timing (<0.1ms overhead; skips all non-OV calls)
  ctx.on('tools/execute', async (exec, next) => {
    const toolName = String(exec?.name || '');
    let isOvTool = toolName.startsWith('mcp__openviking__');
    if (!isOvTool && (toolName === 'bash' || toolName === 'pwsh')) {
      const raw = exec?.arguments;
      const cmd = typeof raw === 'string'
        ? (raw.includes('ov ') ? raw : '')
        : String(raw?.command || '');
      if (cmd && cmd.includes('ov ') && parseOvCliCommand(cmd)) {
        isOvTool = true;
      }
    }
    if (!isOvTool) return next();

    const started = performance.now();
    try {
      return await next();
    } finally {
      telemetry.recordLiveTiming(exec?.callId, performance.now() - started);
    }
  });

  // 2. Passive post-commit session event observer (fire-and-forget, never throws)
  ctx.on('session/event', (session, event) => {
    telemetry.onSessionEvent(session, event);
  });

  // 3. Kick off non-blocking background backfill shortly after boot
  const bootTimer = setTimeout(() => {
    telemetry.ensureBackfill().catch(() => {});
  }, 1500);
  bootTimer.unref?.();

  // 4. Register carrier-neutral exact read-only GET routes on ctx.connection.fetch
  const routes = [
    // ── Server overview (status + stats/memories + observer/* + tasks + local) ──
    {
      path: '/api/ov-observatory/server/overview',
      async handle(url, forceRefresh) {
        if (forceRefresh) ov.clearCache();
        const [statusRes, memStatsRes, sysRes, retRes, modRes, fsRes, tasksRes] = await Promise.all([
          ov.request('/api/v1/system/status', { forceRefresh }),
          ov.request('/api/v1/stats/memories', { forceRefresh, ttlMs: 30_000 }),
          ov.request('/api/v1/observer/system', { forceRefresh }),
          ov.request('/api/v1/observer/retrieval', { forceRefresh }),
          ov.request('/api/v1/observer/models', { forceRefresh, ttlMs: 60_000 }),
          ov.request('/api/v1/observer/filesystem', { forceRefresh }),
          ov.request('/api/v1/tasks?limit=12', { forceRefresh, ttlMs: 15_000 }),
        ]);

        const observer = parseObserverSummary({
          system: sysRes.ok ? sysRes.result : null,
          retrieval: retRes.ok ? retRes.result : null,
          models: modRes.ok ? modRes.result : null,
          filesystem: fsRes.ok ? fsRes.result : null,
        });
        const localDiag = readLocalHookDiagnostics();

        return jsonResponse(200, {
          ok: true,
          connection: ov.getConnectionSummary(),
          online: statusRes.ok,
          statusError: statusRes.ok ? null : statusRes.error,
          user: statusRes.ok ? (statusRes.result?.user || '') : '',
          initialized: Boolean(statusRes.ok && statusRes.result?.initialized),
          memoryStats: memStatsRes.ok ? memStatsRes.result : null,
          observer,
          tasks: tasksRes.ok && Array.isArray(tasksRes.result) ? tasksRes.result : [],
          local: {
            hookStateCount: localDiag.hookStateCount,
            pendingCount: localDiag.pendingCount,
            pendingLatestAt: localDiag.pendingLatestAt,
          },
        });
      },
    },

    // ── Tab 1: Ops summary ──
    {
      path: '/api/ov-observatory/ops/summary',
      async handle(url, forceRefresh) {
        const range = ['today', '7d', '30d'].includes(url.searchParams.get('range'))
          ? url.searchParams.get('range')
          : 'today';
        await telemetry.ensureBackfill({ force: forceRefresh });
        return jsonResponse(200, { ok: true, ...telemetry.getOpsSummary(range) });
      },
    },

    // ── Tab 2: Resource clusters ──
    {
      path: '/api/ov-observatory/resources/clusters',
      async handle(url, forceRefresh) {
        const range = ['today', '7d', '30d'].includes(url.searchParams.get('range'))
          ? url.searchParams.get('range')
          : '7d';
        const channel = ['all', 'recall', 'cli'].includes(url.searchParams.get('channel'))
          ? url.searchParams.get('channel')
          : 'all';
        await telemetry.ensureBackfill({ force: forceRefresh });
        return jsonResponse(200, { ok: true, ...telemetry.getResourceClusters(range, channel) });
      },
    },

    // ── Tab 3: VFS directory listing (strictly read-only) ──
    {
      path: '/api/ov-observatory/vfs/ls',
      async handle(url, forceRefresh) {
        const uri = normalizeVikingUri(url.searchParams.get('uri') || 'viking://');
        if (!uri) return jsonResponse(400, { ok: false, error: 'Valid viking:// URI required' });

        const lsRes = await ov.request(
          `/api/v1/fs/ls?uri=${encodeURIComponent(uri)}&output=original`,
          { forceRefresh, ttlMs: 25_000 },
        );
        if (!lsRes.ok) {
          return jsonResponse(200, { ok: false, error: lsRes.error, uri, entries: [] });
        }
        const rawEntries = Array.isArray(lsRes.result) ? lsRes.result : [];
        const entries = rawEntries
          .map((item) => ({
            name: String(item.name || ''),
            uri: String(item.uri || ''),
            isDir: Boolean(item.isDir || item.is_dir),
            size: Number(item.size) || 0,
            modTime: String(item.modTime || item.mod_time || ''),
            access: String(item.access || 'read'),
          }))
          .sort((a, b) => (a.isDir === b.isDir ? a.name.localeCompare(b.name) : (a.isDir ? -1 : 1)));

        const fileUris = entries.filter((e) => !e.isDir && e.uri).map((e) => e.uri);
        const heatMap = fileUris.length ? telemetry.getBatchUriHeat(fileUris) : {};

        return jsonResponse(200, {
          ok: true,
          uri,
          latencyMs: lsRes.latencyMs,
          cached: lsRes.cached,
          entries: entries.map((e) => ({ ...e, reads7d: heatMap[e.uri] || 0 })),
        });
      },
    },

    // ── Tab 3: VFS L0/L1/L2 content + stat + attrs + 7d read heat ──
    {
      path: '/api/ov-observatory/vfs/content',
      async handle(url, forceRefresh) {
        const uri = normalizeVikingUri(url.searchParams.get('uri') || '');
        if (!uri) return jsonResponse(400, { ok: false, error: 'Valid viking:// URI required' });

        const tier = ['abstract', 'overview', 'read'].includes(url.searchParams.get('tier'))
          ? url.searchParams.get('tier')
          : 'overview';
        const contentPath = `/api/v1/content/${tier}?uri=${encodeURIComponent(uri)}`;
        const [contentRes, statRes, attrsRes] = await Promise.all([
          ov.request(contentPath, { forceRefresh, ttlMs: 30_000 }),
          ov.request(`/api/v1/fs/stat?uri=${encodeURIComponent(uri)}`, { forceRefresh, ttlMs: 30_000 }),
          ov.request(`/api/v1/fs/attrs?uri=${encodeURIComponent(uri)}`, { forceRefresh, ttlMs: 30_000 }),
        ]);

        const contentText = contentRes.ok
          ? (typeof contentRes.result === 'string'
            ? contentRes.result
            : (contentRes.result?.content ?? JSON.stringify(contentRes.result, null, 2)))
          : '';

        const tags = [];
        if (attrsRes.ok && attrsRes.result) {
          const rawTags = attrsRes.result.tags || attrsRes.result.custom_tags || [];
          if (Array.isArray(rawTags)) {
            for (const t of rawTags) tags.push(String(t));
          } else if (rawTags && typeof rawTags === 'object') {
            for (const [k, v] of Object.entries(rawTags)) tags.push(`${k}=${v}`);
          }
        }

        const heat = telemetry.getUriHeat(uri);
        return jsonResponse(200, {
          ok: contentRes.ok,
          error: contentRes.ok ? null : contentRes.error,
          uri,
          tier,
          endpoint: `/api/v1/content/${tier}`,
          latencyMs: contentRes.latencyMs,
          cached: contentRes.cached,
          content: contentText,
          stat: statRes.ok ? statRes.result : null,
          tags,
          heat,
        });
      },
    },

    // ── Tab 3: VFS read-only search (semantic /search/find or path /search/glob) ──
    {
      path: '/api/ov-observatory/vfs/search',
      async handle(url) {
        const q = String(url.searchParams.get('q') || '').trim();
        const mode = url.searchParams.get('mode') === 'glob' ? 'glob' : 'find';
        const targetUri = normalizeVikingUri(url.searchParams.get('uri') || '');
        if (!q) return jsonResponse(200, { ok: true, mode, query: '', items: [] });

        let searchRes;
        if (mode === 'glob') {
          // OV /api/v1/search/glob matches relative to root; bare patterns without '/' only match depth-1.
          // Auto-expand `*notes*` -> `**/*notes*` and bare `notes` -> `**/*notes*` for intuitive UX.
          let pattern = q;
          if (!pattern.includes('/')) {
            const hasWildcard = /[*?[\]]/.test(pattern);
            pattern = hasWildcard ? `**/${pattern}` : `**/*${pattern}*`;
          }
          searchRes = await ov.request('/api/v1/search/glob', {
            method: 'POST',
            body: { pattern, node_limit: 100, ...(targetUri ? { uri: targetUri } : {}) },
            timeoutMs: 8000,
          });
        } else {
          searchRes = await ov.request('/api/v1/search/find', {
            method: 'POST',
            body: { query: q, limit: 20, ...(targetUri ? { target_uri: targetUri } : {}) },
            timeoutMs: 8000,
          });
        }
        if (!searchRes.ok) {
          return jsonResponse(200, { ok: false, mode, query: q, error: searchRes.error, items: [] });
        }
        const items = [];
        const resObj = searchRes.result;
        if (mode === 'glob') {
          const list = Array.isArray(resObj) ? resObj : (Array.isArray(resObj?.matches) ? resObj.matches : []);
          const normalized = [];
          for (const item of list) {
            const u = typeof item === 'string' ? item : String(item?.uri || '');
            if (u) normalized.push({ uri: u, name: u.split('/').pop() || u, score: null, abstract: '', type: 'file' });
          }
          // Prefer non-hidden user/resource/skill files over internal dot-directories like .skill-history
          normalized.sort((a, b) => {
            const aHidden = a.uri.includes('/.') ? 1 : 0;
            const bHidden = b.uri.includes('/.') ? 1 : 0;
            return aHidden - bHidden || a.uri.localeCompare(b.uri);
          });
          items.push(...normalized.slice(0, 30));
        } else if (resObj && typeof resObj === 'object') {
          for (const bucket of ['memories', 'resources', 'skills']) {
            const arr = Array.isArray(resObj[bucket]) ? resObj[bucket] : [];
            for (const m of arr) {
              if (m?.uri) {
                items.push({
                  uri: m.uri,
                  name: m.uri.split('/').pop() || m.uri,
                  score: typeof m.score === 'number' ? Number(m.score.toFixed(2)) : null,
                  abstract: String(m.abstract || '').slice(0, 220),
                  type: m.context_type || bucket,
                });
              }
            }
          }
          items.sort((a, b) => (b.score || 0) - (a.score || 0));
        }
        return jsonResponse(200, { ok: true, mode, query: q, latencyMs: searchRes.latencyMs, items: items.slice(0, 25) });
      },
    },

    // ── Tab 4: Sessions list + hook-state diagnostics ──
    {
      path: '/api/ov-observatory/ops/sessions',
      async handle(url, forceRefresh) {
        const range = ['today', '7d', '30d'].includes(url.searchParams.get('range'))
          ? url.searchParams.get('range')
          : 'today';
        await telemetry.ensureBackfill({ force: forceRefresh });
        return jsonResponse(200, { ok: true, ...telemetry.getSessionsDiagnostics(range) });
      },
    },

    // ── Tab 4: Per-session OV timeline (?id=...) ──
    {
      path: '/api/ov-observatory/ops/session',
      async handle(url) {
        const sid = String(url.searchParams.get('id') || '').trim();
        if (!sid) return jsonResponse(400, { ok: false, error: 'Missing session id' });
        await telemetry.ensureBackfill();
        return jsonResponse(200, { ok: true, ...telemetry.getSessionTimeline(sid) });
      },
    },
  ];

  ctx.effect(() => {
    const disposers = routes.map((rt) => ctx.connection.fetch.register({
      path: rt.path,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: async (request) => {
        const url = parseReqUrl(request);
        if (!url) return jsonResponse(400, { ok: false, error: 'Invalid URL' });
        const forceRefresh = url.searchParams.get('refresh') === '1';
        try {
          return await rt.handle(url, forceRefresh);
        } catch (err) {
          return jsonResponse(500, { ok: false, error: err instanceof Error ? err.message : String(err) });
        }
      },
    }));

    return async () => {
      clearTimeout(bootTimer);
      await Promise.all(disposers.map((d) => Promise.resolve(d()).catch(() => {})));
      telemetry.dispose();
    };
  }, 'ovObservatory.lifecycle');
}
