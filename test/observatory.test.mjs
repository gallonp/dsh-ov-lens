import assert from 'node:assert/strict';
import test from 'node:test';

import {
  classifyUri,
  estimateTokens,
  extractVikingUris,
  normalizeVikingUri,
  parseOvCliCommand,
  parseOvContextMessage,
  parseOvMcpCall,
} from '../lib/uri-cluster.mjs';
import { parseAsciiTable, parseObserverSummary } from '../lib/ov-client.mjs';

test('normalizeVikingUri accepts valid viking:// URIs and rejects host paths', () => {
  assert.equal(normalizeVikingUri('viking://resources/docs/guide.md/'), 'viking://resources/docs/guide.md');
  assert.equal(normalizeVikingUri('"viking://user/alice/memories/profile.md"'), 'viking://user/alice/memories/profile.md');
  assert.equal(normalizeVikingUri('file:///etc/passwd'), '');
  assert.equal(normalizeVikingUri('/etc/passwd'), '');
  assert.equal(normalizeVikingUri('https://example.com'), '');
});

test('classifyUri maps standard OpenViking VFS paths into deterministic L1/L2 buckets', () => {
  assert.deepEqual(classifyUri('viking://user/alice/memories/entities/database/postgres.md'), {
    l1Key: 'entities',
    l1Label: 'Memories · Entities',
    l2Key: 'entities/database',
    l2Label: 'entities / database',
  });
  assert.deepEqual(classifyUri('viking://agent/skills/code-review/SKILL.md'), {
    l1Key: 'skills',
    l1Label: 'Agent skills',
    l2Key: 'skills/code-review',
    l2Label: 'skills / code-review',
  });
  assert.deepEqual(classifyUri('viking://resources/architecture/api-spec.md'), {
    l1Key: 'shared_resources',
    l1Label: 'Shared resources',
    l2Key: 'resources/architecture',
    l2Label: 'resources / architecture',
  });
  assert.deepEqual(classifyUri('viking://user/alice/memories/preferences/git_conventions.md'), {
    l1Key: 'preferences',
    l1Label: 'Memories · Preferences',
    l2Key: 'preferences/git',
    l2Label: 'preferences / git',
  });
  assert.equal(classifyUri('viking://~/sessions/dsh-123/history').l1Key, 'sessions');
});

test('parseOvCliCommand and parseOvMcpCall extract channels, operations, and URIs', () => {
  const cli = parseOvCliCommand('ov read viking://resources/docs/readme.md && echo done');
  assert.equal(cli?.channel, 'cli');
  assert.equal(cli?.subcommand, 'read');
  assert.equal(cli?.opCategory, 'read');
  assert.deepEqual(cli?.uris, ['viking://resources/docs/readme.md']);

  assert.equal(parseOvCliCommand('git status && npm test'), null);

  const mcp = parseOvMcpCall('mcp__openviking__search', JSON.stringify({
    query: 'deployment',
    target_uri: 'viking://resources/ops',
  }));
  assert.equal(mcp?.channel, 'mcp');
  assert.equal(mcp?.opCategory, 'search');
  assert.deepEqual(mcp?.uris, ['viking://resources/ops']);
});

test('parseOvContextMessage extracts recall memories and ignores URI guard notices', () => {
  const recall = parseOvContextMessage({
    source: { plugin: 'openviking', form: 'recall' },
    content: [{
      type: 'text',
      text: '<openviking-context>\n<memory uri="viking://agent/skills/testing/SKILL.md" type="skills" score="0.72" detail="abstract">summary</memory>\n</openviking-context>',
    }],
  });
  assert.equal(recall?.kind, 'recall');
  assert.equal(recall?.memories.length, 1);
  assert.equal(recall?.memories[0].score, 0.72);
  assert.ok(recall.estTokens > 0);

  const notice = parseOvContextMessage({
    source: { plugin: 'openviking', form: 'notice' },
    content: [{ type: 'text', text: '[OpenViking context plugin] URI guard: ...' }],
  });
  assert.equal(notice?.kind, 'notice');
});

test('parseAsciiTable and parseObserverSummary extract primary mount and queue stats', () => {
  const rows = parseAsciiTable(
    '+-------+---------+-------------+\n| Queue | Pending | In Progress |\n+-------+---------+-------------+\n| Sync  |    2    |      1      |\n+-------+---------+-------------+',
  );
  assert.equal(rows.length, 1);
  assert.equal(rows[0].Queue, 'Sync');

  const summary = parseObserverSummary({
    system: {
      is_healthy: true,
      errors: [],
      components: {
        queue: {
          status: '+-------+---------+-------------+-----------+----------+--------+-------+\n| Queue | Pending | In Progress | Processed | Requeued | Errors | Total |\n+-------+---------+-------------+-----------+----------+--------+-------+\n| Embed | 1 | 0 | 50 | 0 | 2 | 51 |',
        },
        vikingdb: {
          is_healthy: true,
          status: 'Backend: local\nCollection: context\nDimension: 1024\nVector count: 4200',
        },
      },
    },
    retrieval: {
      status: '+-------------------+-------+\n| Metric | Value |\n+-------------------+-------+\n| Total Queries | 120 |\n| Avg Latency (ms) | 45.2 |\n| Zero-Result Rate | 1.5% |',
    },
    models: { is_healthy: true, status: 'Embedding dimension: 1024' },
    filesystem: {
      status: 'Mount: /local (plugin: s3fs)\n+-----------+-------+----------+----------+----------+\n| Operation | Count | Avg (ms) | Min (ms) | Max (ms) |\n+-----------+-------+----------+----------+----------+\n| read | 100 | 38.5 | 5 | 200 |\n| stat | 50 | 9.2 | 1 | 30 |\nMount: /mem (plugin: memfs)\n+-----------+-------+----------+----------+----------+\n| Operation | Count | Avg (ms) | Min (ms) | Max (ms) |\n+-----------+-------+----------+----------+----------+\n| read | 10 | 0.01 | 0.01 | 0.02 |',
    },
  });

  assert.equal(summary.healthy, true);
  assert.equal(summary.queue.pending, 1);
  assert.equal(summary.queue.processed, 50);
  assert.equal(summary.vikingdb.vectorCount, 4200);
  assert.equal(summary.retrieval.avgLatencyMs, 45.2);
  // Primary mount must not be overwritten by secondary mount
  assert.equal(summary.filesystem.mount, '/local (plugin: s3fs)');
  assert.equal(summary.filesystem.readAvgMs, 38.5);
  assert.equal(summary.filesystem.statAvgMs, 9.2);
});

test('extractVikingUris and estimateTokens handle mixed text', () => {
  const uris = extractVikingUris('Read viking://resources/a.md and viking://resources/b.md (again viking://resources/a.md)');
  assert.deepEqual(uris, ['viking://resources/a.md', 'viking://resources/b.md']);
  assert.ok(estimateTokens('Hello OpenViking 你好世界') > 4);
});
