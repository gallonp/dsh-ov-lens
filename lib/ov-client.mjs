/**
 * OpenViking Server REST client + local ~/.openviking state reader.
 * Credentials NEVER leave the Host process.
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const DEFAULT_TIMEOUT_MS = 6000;
const DEFAULT_CACHE_TTL_MS = 20_000;

function ovDir() {
  return process.env.OPENVIKING_HOME || join(homedir(), '.openviking');
}

function parseExtraHeadersEnv(raw) {
  if (!raw || typeof raw !== 'string') return {};
  const trimmed = raw.trim();
  if (!trimmed) return {};
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
  } catch { /* fall through */ }
  const out = {};
  for (const part of trimmed.split(',')) {
    const idx = part.indexOf(':');
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
    }
  }
  return out;
}

let cachedConf = null;
let cachedConfSig = '';

/**
 * Load OpenViking connection config from ~/.openviking/ovcli.conf + env overrides.
 */
export function loadOvConnection(pluginConfig = {}) {
  const confPath = process.env.OPENVIKING_CONFIG_FILE || join(ovDir(), 'ovcli.conf');
  let sig = 'missing';
  try {
    const st = statSync(confPath);
    sig = `${confPath}:${st.mtimeMs}:${st.size}`;
  } catch { /* missing */ }

  if (!cachedConf || cachedConfSig !== sig) {
    let parsed = {};
    try {
      if (sig !== 'missing') {
        parsed = JSON.parse(readFileSync(confPath, 'utf8'));
      }
    } catch {
      parsed = {};
    }
    cachedConf = parsed;
    cachedConfSig = sig;
  }

  const file = cachedConf || {};
  const dshPlugin = file?.plugin?.dsh && typeof file.plugin.dsh === 'object' ? file.plugin.dsh : {};
  const sharedPlugin = file?.plugin && typeof file.plugin === 'object' ? file.plugin : {};

  const baseUrl = String(
    pluginConfig.endpoint || process.env.OPENVIKING_URL || file.url || file.endpoint || '',
  ).trim().replace(/\/+$/, '');

  const apiKey = String(
    pluginConfig.apiKey || process.env.OPENVIKING_API_KEY || file.api_key || file.apiKey || '',
  ).trim();

  const extraHeaders = {
    ...(file.extra_headers && typeof file.extra_headers === 'object' ? file.extra_headers : {}),
    ...parseExtraHeadersEnv(process.env.OPENVIKING_EXTRA_HEADERS),
  };

  const debugEnabled = Boolean(
    process.env.OPENVIKING_DEBUG === 'true'
    || process.env.OPENVIKING_DEBUG === '1'
    || dshPlugin.debug
    || sharedPlugin.debug,
  );
  const debugLogPath = String(
    process.env.OPENVIKING_DEBUG_LOG || dshPlugin.debugLogPath || sharedPlugin.debugLogPath || '',
  ).trim();

  const mcpEnabled = dshPlugin.mcpEnabled !== undefined
    ? Boolean(dshPlugin.mcpEnabled)
    : (sharedPlugin.mcpEnabled !== undefined ? Boolean(sharedPlugin.mcpEnabled) : true);

  return {
    confPath,
    confExists: sig !== 'missing',
    baseUrl,
    apiKey,
    hasApiKey: Boolean(apiKey),
    extraHeaders,
    mcpEnabled,
    debugEnabled,
    debugLogPath,
    account: String(file.account || '').trim(),
    user: String(file.user || '').trim(),
  };
}

/**
 * Create a Host-side cached OpenViking HTTP client.
 */
export function createOvClient(pluginConfig = {}) {
  const cache = new Map();
  const defaultTtlMs = Math.max(2000, Number(pluginConfig.cacheTtlMs) || DEFAULT_CACHE_TTL_MS);

  async function request(path, { method = 'GET', body, timeoutMs = DEFAULT_TIMEOUT_MS, ttlMs = defaultTtlMs, forceRefresh = false } = {}) {
    const conn = loadOvConnection(pluginConfig);
    if (!conn.baseUrl) {
      return { ok: false, status: 0, error: 'OpenViking endpoint not configured (~/.openviking/ovcli.conf)', result: null, latencyMs: 0, cached: false };
    }

    const cacheKey = method === 'GET' ? `GET:${conn.baseUrl}${path}` : '';
    const now = Date.now();
    if (cacheKey && !forceRefresh) {
      const hit = cache.get(cacheKey);
      if (hit && now - hit.ts < ttlMs) {
        return { ...hit.value, cached: true };
      }
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.max(1000, timeoutMs));
    const started = performance.now();
    try {
      const headers = {
        'Content-Type': 'application/json',
        ...conn.extraHeaders,
      };
      if (conn.apiKey) headers.Authorization = `Bearer ${conn.apiKey}`;
      const res = await fetch(`${conn.baseUrl}${path}`, {
        method,
        headers,
        body: body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
        signal: controller.signal,
      });
      const latencyMs = Math.round(performance.now() - started);
      const contentType = res.headers.get('content-type') || '';
      const rawText = await res.text();
      let parsed = null;
      if (rawText) {
        try {
          parsed = JSON.parse(rawText);
        } catch {
          parsed = null;
        }
      }
      if (parsed === null && res.ok && contentType && !/json/i.test(contentType)) {
        return { ok: false, status: res.status, error: `Non-JSON response (${contentType})`, result: null, latencyMs, cached: false };
      }
      if (!res.ok || parsed?.status === 'error') {
        const msg = parsed?.error?.message || parsed?.message || `HTTP ${res.status}`;
        return { ok: false, status: res.status, error: msg, result: null, latencyMs, cached: false };
      }
      const value = {
        ok: true,
        status: res.status,
        result: parsed?.result !== undefined ? parsed.result : (parsed ?? rawText),
        error: null,
        latencyMs,
        cached: false,
      };
      if (cacheKey) {
        cache.set(cacheKey, { ts: now, value });
        if (cache.size > 200) {
          const oldest = cache.keys().next().value;
          if (oldest) cache.delete(oldest);
        }
      }
      return value;
    } catch (err) {
      const latencyMs = Math.round(performance.now() - started);
      const msg = err?.name === 'AbortError' ? `Request timeout (${timeoutMs}ms)` : (err?.message || String(err));
      return { ok: false, status: 0, error: msg, result: null, latencyMs, cached: false };
    } finally {
      clearTimeout(timer);
    }
  }

  function clearCache() {
    cache.clear();
  }

  return { request, clearCache, getConnectionSummary: () => {
    const c = loadOvConnection(pluginConfig);
    return {
      baseUrl: c.baseUrl,
      confExists: c.confExists,
      hasApiKey: c.hasApiKey,
      user: c.user,
      mcpEnabled: c.mcpEnabled,
      debugEnabled: c.debugEnabled,
      debugLogPath: c.debugLogPath,
    };
  } };
}

/**
 * Parse OpenViking ASCII observer tables into structured metrics.
 */
export function parseAsciiTable(text) {
  if (!text || typeof text !== 'string') return [];
  const rows = [];
  let headers = null;
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) continue;
    const cells = trimmed.slice(1, -1).split('|').map((c) => c.trim());
    if (!headers) {
      headers = cells;
    } else if (cells.length === headers.length) {
      const obj = {};
      for (let i = 0; i < headers.length; i++) obj[headers[i]] = cells[i];
      rows.push(obj);
    }
  }
  return rows;
}

export function parseObserverSummary({ system, retrieval, models, filesystem }) {
  const out = {
    healthy: Boolean(system?.is_healthy),
    errors: Array.isArray(system?.errors) ? system.errors : [],
    queue: { pending: 0, inProgress: 0, processed: 0, requeued: 0, errors: 0, items: [] },
    vikingdb: { backend: '', collection: '', dimension: 0, vectorCount: 0, healthy: true },
    retrieval: { totalQueries: 0, totalResults: 0, avgResults: 0, zeroResultRate: '0%', avgLatencyMs: 0, maxLatencyMs: 0, avgScore: 0 },
    filesystem: { mount: '', readAvgMs: 0, statAvgMs: 0, writeAvgMs: 0, readCount: 0 },
    models: { healthy: Boolean(models?.is_healthy), embeddingDim: 0, vlmModels: [] },
  };

  // Queue
  const queueText = system?.components?.queue?.status || '';
  const qRows = parseAsciiTable(queueText);
  for (const r of qRows) {
    const name = r.Queue || '';
    if (!name || name.toLowerCase() === 'total') continue;
    const pending = Number(r.Pending) || 0;
    const inProgress = Number(r['In Progress']) || 0;
    const processed = Number(r.Processed) || 0;
    const requeued = Number(r.Requeued) || 0;
    const errors = Number(r.Errors) || 0;
    out.queue.pending += pending;
    out.queue.inProgress += inProgress;
    out.queue.processed += processed;
    out.queue.requeued += requeued;
    out.queue.errors += errors;
    out.queue.items.push({ name, pending, inProgress, processed, requeued, errors });
  }

  // VikingDB
  const vdbComp = system?.components?.vikingdb;
  if (vdbComp?.status) {
    out.vikingdb.healthy = Boolean(vdbComp.is_healthy);
    const s = vdbComp.status;
    out.vikingdb.backend = (s.match(/Backend:\s*(.+)/)?.[1] || '').trim();
    out.vikingdb.collection = (s.match(/Collection:\s*(.+)/)?.[1] || '').trim();
    out.vikingdb.dimension = Number(s.match(/Dimension:\s*(\d+)/)?.[1] || 0);
    out.vikingdb.vectorCount = Number(s.match(/Vector count:\s*(\d+)/)?.[1] || 0);
  }

  // Retrieval
  if (retrieval?.status) {
    const map = {};
    for (const r of parseAsciiTable(retrieval.status)) {
      if (r.Metric) map[r.Metric] = r.Value;
    }
    out.retrieval.totalQueries = Number(map['Total Queries']) || 0;
    out.retrieval.totalResults = Number(map['Total Results']) || 0;
    out.retrieval.avgResults = Number(map['Avg Results/Query']) || 0;
    out.retrieval.zeroResultRate = map['Zero-Result Rate'] || '0%';
    out.retrieval.avgScore = Number(map['Avg Score']) || 0;
    out.retrieval.avgLatencyMs = Number(map['Avg Latency (ms)']) || 0;
    out.retrieval.maxLatencyMs = Number(map['Max Latency (ms)']) || 0;
  }

  // Filesystem (keep first / primary mount metrics instead of letting secondary mounts overwrite)
  if (filesystem?.status) {
    const primarySection = filesystem.status.split(/\nMount:/)[0];
    const mountMatch = primarySection.match(/Mount:\s*(.+)/);
    out.filesystem.mount = mountMatch ? mountMatch[1].trim() : '';
    for (const r of parseAsciiTable(primarySection)) {
      const op = r.Operation;
      if (op === 'read') {
        out.filesystem.readAvgMs = Number(r['Avg (ms)']) || 0;
        out.filesystem.readCount = Number(r.Count) || 0;
      } else if (op === 'stat') {
        out.filesystem.statAvgMs = Number(r['Avg (ms)']) || 0;
      } else if (op === 'write') {
        out.filesystem.writeAvgMs = Number(r['Avg (ms)']) || 0;
      }
    }
  }

  // Models
  if (models?.status) {
    out.models.embeddingDim = Number(models.status.match(/Embedding dimension:\s*(\d+)/)?.[1] || 0);
    for (const r of parseAsciiTable(models.status)) {
      if (r.Model) out.models.vlmModels.push({ model: r.Model, provider: r.Provider || '', status: r.Status || '' });
    }
  }

  return out;
}

/**
 * Read local ~/.openviking/hook-state/dsh/*.json and ~/.openviking/pending/ health.
 */
export function readLocalHookDiagnostics() {
  const base = ovDir();
  const hookDir = join(base, 'hook-state', 'dsh');
  const pendingDir = join(base, 'pending');
  const bySessionId = new Map();

  if (existsSync(hookDir)) {
    try {
      const files = readdirSync(hookDir).filter((f) => f.endsWith('.json'));
      for (const file of files) {
        try {
          const full = join(hookDir, file);
          const raw = JSON.parse(readFileSync(full, 'utf8'));
          const baseName = file.replace(/\.json$/, '');
          // Key could be `<sessionId>` or `<sessionId>__subagent`
          const nativeId = baseName.split('__')[0];
          let commitThreshold = 100_000;
          try {
            const policy = typeof raw.commitPolicy === 'string' ? JSON.parse(raw.commitPolicy) : raw.commitPolicy;
            if (policy && Number(policy.pending_token_threshold) > 0) {
              commitThreshold = Number(policy.pending_token_threshold);
            }
          } catch { /* keep default */ }

          bySessionId.set(nativeId, {
            stateKey: baseName,
            lastSessionStartAt: Number(raw.lastSessionStartAt) || 0,
            promptAt: Number(raw.promptAt) || 0,
            profileHash: raw.profileHash ? String(raw.profileHash).slice(0, 8) : '',
            profileStale: Boolean(raw.profileStale),
            historyPointerSent: Boolean(raw.historyPointerSent),
            capturedSinceCommit: Number(raw.capturedSinceCommit) || 0,
            commitThreshold,
          });
        } catch { /* skip unreadable file */ }
      }
    } catch { /* ignore */ }
  }

  let pendingCount = 0;
  let pendingLatestAt = 0;
  if (existsSync(pendingDir)) {
    try {
      const st = statSync(pendingDir);
      pendingLatestAt = st.mtimeMs;
      const items = readdirSync(pendingDir).filter((f) => !f.startsWith('.'));
      pendingCount = items.length;
    } catch { /* ignore */ }
  }

  return {
    bySessionId,
    hookStateCount: bySessionId.size,
    pendingCount,
    pendingLatestAt,
  };
}
