'use strict';

// Phase 5 feedback funnel (docs/FEEDBACK.md): the website's private Blob store, write caps,
// anonymous gap counts, suggestions and the weekly gap report.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const feedback = require('../lib/feedback');
const { reportOutcome } = require('../lib/kit-delivery');
const { handleRequest } = require('../lib/kit-http');

const envKeys = ['KNACKHOUND_OUTCOME_FILE', 'KNACKHOUND_OUTCOME_URL', 'KNACKHOUND_FEEDBACK_BLOB', 'KNACKHOUND_GAP_COUNTERS',
  'KNACKHOUND_FEEDBACK_RETENTION_DAYS'];

function withStore(t, env = {}) {
  const saved = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
  for (const key of envKeys) delete process.env[key];
  Object.assign(process.env, env);
  const puts = [];
  const deferred = [];
  feedback.useBlobStore({
    put: async (pathname, body, options) => {
      puts.push({ pathname, body, options });
      return { pathname };
    },
    defer: (task) => deferred.push(task),
  });
  feedback._resetCaps();
  t.after(() => {
    feedback.useBlobStore(null);
    feedback._resetCaps();
    for (const key of envKeys) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  });
  return { puts, deferred };
}

const flush = async (deferred) => {
  while (deferred.length) await deferred.shift()();
};

test('the Blob store records nothing until the operator turns it on', async (t) => {
  const { puts } = withStore(t);
  const result = await reportOutcome({ consent: true, result: 'useful', ids: ['frontend/frontend-design'] });
  assert.equal(result.recorded, false);
  assert.equal(puts.length, 0);
  assert.equal(feedback.countGap({ task: 'Review this NDA for my startup' }, 'no_match'), false);
});

test('outcome reports go to a private blob with a random suffix and an optional expiry', async (t) => {
  const { puts } = withStore(t, { KNACKHOUND_FEEDBACK_BLOB: '1', KNACKHOUND_FEEDBACK_RETENTION_DAYS: '90' });
  const result = await reportOutcome({ consent: true, result: 'mixed', ids: ['frontend/frontend-design'],
    brief: 'mail me at someone@example.com', shareBrief: false });
  assert.equal(result.recorded, true);
  assert.equal(puts.length, 1);
  assert.match(puts[0].pathname, /^outcomes\/\d{4}-\d{2}-\d{2}\/outcome\.json$/);
  assert.deepEqual(puts[0].options, { access: 'private', addRandomSuffix: true, contentType: 'application/json', ttlDays: 90 });
  const stored = JSON.parse(puts[0].body);
  assert.equal(stored.brief, undefined, 'a brief is kept only when shared');
  assert.equal(stored.result, 'mixed');
});

test('a store failure is reported, never thrown', async (t) => {
  withStore(t, { KNACKHOUND_FEEDBACK_BLOB: '1' });
  feedback.useBlobStore({ put: async () => { throw new Error('down'); } });
  const result = await reportOutcome({ consent: true, result: 'useful', ids: [] });
  assert.equal(result.recorded, false);
  assert.match(result.reason, /could not be reached/);
});

test('writes are capped per minute with no per-person state', async (t) => {
  const { puts } = withStore(t, { KNACKHOUND_FEEDBACK_BLOB: '1' });
  for (let i = 0; i < feedback.writeCaps.outcomes; i += 1) {
    assert.equal((await reportOutcome({ consent: true, result: 'useful', ids: [] })).recorded, true);
  }
  const over = await reportOutcome({ consent: true, result: 'useful', ids: [] });
  assert.equal(over.recorded, false);
  assert.match(over.reason, /Too many/);
  assert.equal(puts.length, feedback.writeCaps.outcomes);
});

test('a gap count holds only the day, status, a fixed domain and a fixed action', async (t) => {
  const { puts, deferred } = withStore(t, { KNACKHOUND_FEEDBACK_BLOB: '1', KNACKHOUND_GAP_COUNTERS: '1' });
  const secret = 'Review the NDA for Project Bluebird with acme@example.com';
  assert.equal(feedback.countGap({ task: secret }, 'ready'), false, 'a READY card is not a gap');
  assert.equal(feedback.countGap({ task: secret }, 'no_match'), true);
  assert.equal(puts.length, 0, 'the write waits until after the response');
  await flush(deferred);
  assert.equal(puts.length, 1);
  const { pathname, body } = puts[0];
  assert.match(pathname, /^gaps\/\d{4}-\d{2}-\d{2}\/no_match\/legal-compliance\/unknown\/n\.json$/);
  assert.equal(body, '1');
  assert.doesNotMatch(pathname + body, /bluebird|acme|nda|review/i);
  assert.deepEqual(feedback.parseGapPath(pathname.replace('n.json', 'n-AbCdEfGhIjKlMnOpQrStUvWxYz1234.json')),
    { date: pathname.split('/')[1], status: 'no_match', domain: 'legal-compliance', action: 'unknown' });
  // A host-supplied domain outside the fixed list never reaches a count.
  assert.equal(feedback.gapCount({ task: 'x', intent: { domain: 'my secret project' } }, 'partial').domain, 'unknown');
});

test('the HTTP routes count gaps and accept site feedback and suggestions', async (t) => {
  const { puts, deferred } = withStore(t, { KNACKHOUND_FEEDBACK_BLOB: '1', KNACKHOUND_GAP_COUNTERS: '1' });
  const post = (pathname, body) => handleRequest(new Request('http://localhost' + pathname, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  }));
  const card = await (await post('/api/find-kit', { task: 'What numbers will win the lottery this week' })).json();
  assert.notEqual(card.status, 'ready');
  await flush(deferred);
  assert.ok(puts.some(({ pathname }) => pathname.startsWith('gaps/')), JSON.stringify(puts));

  const rated = await (await post('/api/feedback', { type: 'outcome', result: 'unhelpful', status: card.status,
    offered: [], ids: [] })).json();
  assert.equal(rated.recorded, true);
  assert.equal(JSON.parse(puts.find(({ pathname }) => pathname.startsWith('outcomes/')).body).source, 'site');
  assert.equal((await post('/api/feedback', { type: 'outcome', result: 'mixed', brief: 'my task' })).status, 400);
  const suggested = await (await post('/api/feedback', { type: 'suggestion', kind: 'skill',
    url: 'https://github.com/example/skills/tree/main/tax-forms?ref=x#top', note: 'Tax forms, ping me at a@b.co' })).json();
  assert.equal(suggested.recorded, true);
  const suggestion = JSON.parse(puts.find(({ pathname }) => pathname.startsWith('suggestions/')).body);
  assert.equal(suggestion.type, 'suggestion');
  assert.equal(suggestion.url, 'https://github.com/example/skills/tree/main/tax-forms', 'query and fragment are dropped');
  assert.equal(suggestion.note, 'Tax forms, ping me at [email]');
  assert.equal((await post('/api/feedback', { type: 'suggestion', kind: 'skill', url: 'http://example.com/x' })).status, 400);
  assert.equal((await post('/api/feedback', { type: 'other' })).status, 400);
  const cross = await handleRequest(new Request('http://localhost/api/feedback', {
    method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://evil.example' }, body: '{}',
  }));
  assert.equal(cross.status, 403);
});

test('the gap report aggregates fixed fields and turns top domains into refresh phrases', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kh-gap-'));
  const input = path.join(dir, 'feedback.jsonl');
  const lines = [
    { result: 'useful', ids: [], offered: ['frontend/frontend-design'], picked: 'frontend/frontend-design', date: '2026-12-01' },
    ...Array.from({ length: 3 }, () => ({ type: 'gap', date: '2026-12-01', status: 'no_match', domain: 'legal-compliance', action: 'unknown' })),
    { type: 'gap', date: '2026-12-02', status: 'partial', domain: 'health-lifestyle', action: 'plan' },
    { type: 'gap', date: '2026-12-02', status: 'no_match', domain: 'made up', action: 'Free Text Here' },
    { type: 'suggestion', kind: 'resource', url: 'https://example.com/guide', date: '2026-12-02' },
  ];
  fs.writeFileSync(input, lines.map((line) => JSON.stringify(line)).join('\n') + '\n');
  const markdown = execFileSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'feedback-report.js'), input, '--out', dir],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const report = JSON.parse(fs.readFileSync(path.join(dir, 'bench', 'scorecard', 'gap-report.json'), 'utf8'));
  assert.deepEqual(report.missesByDomain, { 'legal-compliance': 3, 'health-lifestyle': 1 });
  assert.equal(report.dropped, 1, 'a count with free text is dropped');
  assert.deepEqual(report.pickedRank, { 1: 1 });
  assert.equal(report.suggestions.length, 1);
  const { queries } = JSON.parse(fs.readFileSync(path.join(dir, 'catalog', 'gap-queries.json'), 'utf8'));
  assert.deepEqual(queries.map(({ query }) => query), ['legal compliance', 'health lifestyle']);
  assert.match(markdown, /# KnackHound gap report/);
  assert.match(markdown, /legal-compliance \| unknown \| no_match \| 3/);
});
