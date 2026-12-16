/**
 * Deterministic, zero-LLM-cost URI clustering and OpenViking invocation parsers.
 * Classifies standard OpenViking viking:// VFS paths into L1 (top-level bucket)
 * and L2 (semantic directory cluster) without calling any model.
 */

const OV_CLI_SUBCOMMANDS = new Set([
  'find', 'search', 'read', 'abstract', 'overview', 'ls', 'tree', 'stat',
  'grep', 'glob', 'add-resource', 'add-skill', 'session', 'status', 'skills',
  'ls-sessions', 'commit', 'write', 'edit', 'rm', 'mv', 'cp', 'mkdir', 'tag',
]);

const WRITE_SUBCOMMANDS = new Set([
  'write', 'edit', 'add-resource', 'add-skill', 'rm', 'mv', 'cp', 'mkdir', 'tag', 'commit',
]);

/**
 * Normalize a viking:// URI (strip surrounding quotes/punctuation and trailing slash).
 */
export function normalizeVikingUri(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let u = raw.trim().replace(/^['"`(<]+|['"`>),.;:]+$/g, '');
  if (!u.startsWith('viking://')) return '';
  if (u.length > 'viking://'.length) u = u.replace(/\/+$/, '');
  return u;
}

/**
 * Extract all unique viking:// URIs appearing in arbitrary text.
 */
export function extractVikingUris(text) {
  if (!text || typeof text !== 'string') return [];
  const matches = text.match(/viking:\/\/[^\s"'`<>()\\]+/g) || [];
  const seen = new Set();
  const out = [];
  for (const m of matches) {
    const clean = normalizeVikingUri(m);
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  return out;
}

/**
 * Fast heuristic token count for mixed CJK/ASCII text without external tokenizer dependencies.
 */
export function estimateTokens(text) {
  if (!text || typeof text !== 'string') return 0;
  const len = text.length;
  if (len === 0) return 0;
  let cjk = 0;
  const sampleLen = Math.min(len, 4000);
  for (let i = 0; i < sampleLen; i++) {
    const code = text.charCodeAt(i);
    if (code >= 0x4e00 && code <= 0x9fff) cjk++;
  }
  const cjkRatio = cjk / sampleLen;
  const charsPerTok = 4 * (1 - cjkRatio) + 1.6 * cjkRatio;
  return Math.max(1, Math.round(len / charsPerTok));
}

/**
 * Classify a viking:// URI into deterministic L1 (top-level bucket) and L2 (directory cluster).
 */
export function classifyUri(rawUri) {
  const uri = normalizeVikingUri(rawUri);
  if (!uri) {
    return {
      l1Key: 'other',
      l1Label: 'Other resources',
      l2Key: 'other/unknown',
      l2Label: 'other / unknown',
    };
  }
  const rest = uri.slice('viking://'.length);
  const parts = rest.split('/').filter(Boolean);
  if (parts.length === 0) {
    return { l1Key: 'other', l1Label: 'Root', l2Key: 'root', l2Label: 'viking://' };
  }

  let scope = parts[0];
  let sub = parts.slice(1);
  if (scope === 'user' && sub.length >= 1) {
    sub = sub.slice(1);
    scope = 'user';
  } else if (scope === '~') {
    scope = 'user';
  }

  if (scope === 'agent' && sub[0] === 'skills') {
    const skillName = sub[1] || 'catalog';
    return {
      l1Key: 'skills',
      l1Label: 'Agent skills',
      l2Key: `skills/${skillName}`,
      l2Label: `skills / ${skillName}`,
    };
  }

  if (scope === 'resources') {
    const bucket = sub[0] || 'root';
    const domain = sub[1] && !sub[1].includes('.') ? `${bucket} / ${sub[1]}` : bucket;
    return {
      l1Key: 'shared_resources',
      l1Label: 'Shared resources',
      l2Key: `resources/${domain.replace(/\s+/g, '')}`,
      l2Label: `resources / ${domain}`,
    };
  }

  if (scope === 'user') {
    const area = sub[0] || '';
    if (area === 'skills') {
      const skillName = sub[1] || 'personal';
      return {
        l1Key: 'skills',
        l1Label: 'Agent skills',
        l2Key: `skills/user_${skillName}`,
        l2Label: `skills / ${skillName}`,
      };
    }
    if (area === 'resources') {
      const bucket = sub[1] && !sub[1].includes('.') ? sub[1] : 'general';
      return {
        l1Key: 'user_resources',
        l1Label: 'Personal resources',
        l2Key: `user_resources/${bucket}`,
        l2Label: `user_resources / ${bucket}`,
      };
    }
    if (area === 'sessions') {
      return {
        l1Key: 'sessions',
        l1Label: 'Session archives',
        l2Key: 'sessions/history_archive',
        l2Label: 'sessions / history_archive',
      };
    }
    if (area === 'memories') {
      const memType = sub[1] || 'root';
      if (memType === 'profile.md' || memType === 'profile') {
        return {
          l1Key: 'profile',
          l1Label: 'User profile',
          l2Key: 'profile/user_profile',
          l2Label: 'memories / profile',
        };
      }
      if (memType === 'entities') {
        const subtype = sub[2] && !sub[2].includes('.') ? sub[2] : 'general';
        return {
          l1Key: 'entities',
          l1Label: 'Memories · Entities',
          l2Key: `entities/${subtype}`,
          l2Label: `entities / ${subtype}`,
        };
      }
      if (memType === 'preferences') {
        // preferences/<topic>/<file.md> or preferences/<file.md>
        const subdir = sub.length >= 4 && !sub[2].includes('.')
          ? sub[2]
          : groupPreferenceByPrefix(sub[sub.length - 1] || 'general');
        return {
          l1Key: 'preferences',
          l1Label: 'Memories · Preferences',
          l2Key: `preferences/${subdir}`,
          l2Label: `preferences / ${subdir}`,
        };
      }
      if (memType === 'events' || memType === 'cases' || memType === 'trajectories' || memType === 'experiences') {
        return {
          l1Key: 'events_cases',
          l1Label: 'Memories · Events & cases',
          l2Key: `memories/${memType}`,
          l2Label: `memories / ${memType}`,
        };
      }
      return {
        l1Key: 'entities',
        l1Label: 'Memories · Entities',
        l2Key: `memories/${memType}`,
        l2Label: `memories / ${memType}`,
      };
    }
  }

  return {
    l1Key: 'other',
    l1Label: 'Other resources',
    l2Key: `${scope}/${sub[0] || 'root'}`,
    l2Label: `${scope} / ${sub[0] || 'root'}`,
  };
}

/**
 * Group flat preference filenames by their first token prefix (e.g. `git_workflow.md` -> `git`).
 */
function groupPreferenceByPrefix(fileName) {
  const base = String(fileName || '').replace(/\.[^.]+$/, '').trim().toLowerCase();
  const match = base.match(/^([a-z0-9]{2,20})[_-\s]/);
  return match ? match[1] : 'general';
}

/**
 * Detect whether a bash/pwsh command invokes the `ov` CLI and extract subcommand + target URIs.
 */
export function parseOvCliCommand(command) {
  if (!command || typeof command !== 'string') return null;
  const re = /(?:^|[;&|\n(]\s*)(?:[A-Z_][A-Z0-9_]*=\S+\s+)*(?:\/\S+\/)?ov\s+([a-z][a-z0-9-]*)\b/g;
  let match;
  let subcommand = '';
  while ((match = re.exec(command)) !== null) {
    const candidate = match[1].toLowerCase();
    if (OV_CLI_SUBCOMMANDS.has(candidate)) {
      subcommand = candidate;
      break;
    }
  }
  if (!subcommand) return null;
  const uris = extractVikingUris(command);
  const opCategory = mapOpCategory(subcommand);
  return {
    channel: 'cli',
    subcommand,
    opCategory,
    isWrite: WRITE_SUBCOMMANDS.has(subcommand),
    uris,
  };
}

/**
 * Detect whether a tool call is an `mcp__openviking__*` tool and parse its URIs.
 */
export function parseOvMcpCall(toolName, rawArgs) {
  if (!toolName || typeof toolName !== 'string') return null;
  const m = toolName.match(/^mcp__openviking__(.+)$/);
  if (!m) return null;
  const subcommand = m[1].toLowerCase();
  let argsObj = rawArgs;
  if (typeof rawArgs === 'string') {
    try {
      argsObj = JSON.parse(rawArgs);
    } catch {
      argsObj = { raw: rawArgs };
    }
  }
  const uris = [];
  const collect = (val) => {
    if (typeof val === 'string') {
      for (const u of extractVikingUris(val)) uris.push(u);
    } else if (Array.isArray(val)) {
      for (const item of val) collect(item);
    } else if (val && typeof val === 'object') {
      for (const v of Object.values(val)) collect(v);
    }
  };
  collect(argsObj);
  return {
    channel: 'mcp',
    subcommand,
    opCategory: mapOpCategory(subcommand),
    isWrite: WRITE_SUBCOMMANDS.has(subcommand),
    uris: [...new Set(uris)],
  };
}

function mapOpCategory(subcommand) {
  if (subcommand === 'find' || subcommand === 'search' || subcommand === 'grep' || subcommand === 'glob') {
    return 'search';
  }
  if (subcommand === 'read' || subcommand === 'abstract' || subcommand === 'overview') {
    return 'read';
  }
  if (subcommand === 'ls' || subcommand === 'tree' || subcommand === 'stat' || subcommand === 'skills' || subcommand === 'status') {
    return 'list';
  }
  if (WRITE_SUBCOMMANDS.has(subcommand)) {
    return 'write';
  }
  return 'other';
}

/**
 * Parse `<openviking-context ...>...</openviking-context>` blocks inside a user/message event.
 */
export function parseOvContextMessage(eventData) {
  if (!eventData || typeof eventData !== 'object') return null;
  const source = eventData.source;
  const contentBlocks = Array.isArray(eventData.content) ? eventData.content : [];
  let text = '';
  for (const blk of contentBlocks) {
    if (blk && blk.type === 'text' && typeof blk.text === 'string') {
      text += (text ? '\n' : '') + blk.text;
    }
  }
  if (!text) return null;

  const isPluginMarked = Boolean(
    source && (source.plugin === 'openviking' || source.kind === 'openviking' || String(source.plugin || '').includes('openviking')),
  );
  const hasTag = text.includes('<openviking-context');
  if (!isPluginMarked && !hasTag) return null;

  const isNotice = source?.form === 'notice' || text.includes('[OpenViking context plugin] URI guard');
  if (isNotice) {
    return {
      kind: 'notice',
      charCount: text.length,
      estTokens: estimateTokens(text),
      memories: [],
    };
  }

  const isSessionStart = source?.form === 'instructions' || text.includes('<openviking-context source="session-start">');
  const memories = [];

  const memRe = /<memory\s+([^>]+)>/g;
  let m;
  while ((m = memRe.exec(text)) !== null) {
    const attrs = m[1];
    const uriMatch = attrs.match(/uri="([^"]+)"/);
    const typeMatch = attrs.match(/type="([^"]+)"/);
    const scoreMatch = attrs.match(/score="([^"]+)"/);
    const detailMatch = attrs.match(/detail="([^"]+)"/);
    if (uriMatch) {
      const uri = normalizeVikingUri(uriMatch[1]);
      if (uri) {
        memories.push({
          uri,
          type: typeMatch ? typeMatch[1] : 'unknown',
          score: scoreMatch ? Number(scoreMatch[1]) : null,
          detail: detailMatch ? detailMatch[1] : '',
        });
      }
    }
  }

  const profileMatch = text.match(/<user-profile\s+uri="([^"]+)"/);
  if (profileMatch) {
    const uri = normalizeVikingUri(profileMatch[1]);
    if (uri) memories.push({ uri, type: 'profile', score: null, detail: 'full' });
  }

  return {
    kind: isSessionStart ? 'session_start' : 'recall',
    charCount: text.length,
    estTokens: estimateTokens(text),
    memories,
  };
}
