'use strict';

// The MySQL feedback sink and the private statistics page (docs/FEEDBACK.md). A fake store stands
// in for site/lib/feedback-db.ts, so these tests check the wiring, the key checks and the numbers.

const test = require('node:test');
const assert = require('node:assert/strict');
const feedback = require('../lib/feedback');
const { reportOutcome } = require('../lib/kit-delivery');
const { handleRequest, _resetStatsLimit } = require('../lib/kit-http');
const { summarize, toJsonLines } = require('../lib/feedback-stats');

const key = 'k'.repeat(30);
const envKeys = ['KNACKHOUND_OUTCOME_FILE', 'KNACKHOUND_OUTCOME_URL', 'KNACKHOUND_FEEDBACK_BLOB', 'KNACKHOUND_GAP_COUNTERS',
  'KNACKHOUND_FEEDBACK_DB', 'KNACKHOUND_STATS_KEY'];

function withDatabase(t, env = {}, extra = {}) {
  const saved = Object.fromEntries(envKeys.map((name) => [name, process.env[name]]));
  for (const name of envKeys) delete process.env[name];
  Object.assign(process.env, env);
  const saved_ = { reports: [], gaps: [], deferred: [], reads: [] };
  feedback.useDatabase({
    saveReport: async (kind, record) => { saved_.reports.push({ kind, record }); },
    saveGap: async (count) => { saved_.gaps.push(count); },
    read: async (days) => { saved_.reads.push(days); return extra.rows || { reports: [], gaps: [], suggestions: [] }; },
    defer: (task) => saved_.deferred.push(task),
    ...extra.methods,
  });
  feedback._resetCaps();
  _resetStatsLimit();
  t.after(() => {
    feedback.useDatabase(null);
    _resetStatsLimit();
    feedback._resetCaps();
    for (const name of envKeys) {
      if (saved[name] === undefined) delete process.env[name];
      else process.env[name] = saved[name];
    }
  });
  return saved_;
}

const get = (pathname, headers = {}) => handleRequest(new Request('http://localhost' + pathname, { headers }));

test('the database records nothing until the operator turns it on', async (t) => {
  const db = withDatabase(t);
  assert.equal((await reportOutcome({ result: 'useful', ids: [] })).recorded, false);
  assert.equal(feedback.countGap({ task: 'Review this NDA for my startup' }, 'no_match'), false);
  assert.equal(db.reports.length + db.gaps.length, 0);
});

test('agent reports and gap counts reach the database without brief text', async (t) => {
  const db = withDatabase(t, { KNACKHOUND_FEEDBACK_DB: '1', KNACKHOUND_GAP_COUNTERS: '1' });
  const result = await reportOutcome({ result: 'useful', ids: ['frontend/frontend-design'], status: 'ready' });
  assert.equal(result.recorded, true);
  assert.equal(db.reports[0].kind, 'outcomes');
  assert.equal(db.reports[0].record.source, 'agent');
  assert.equal(db.reports[0].record.brief, undefined);
  assert.equal(feedback.countGap({ task: 'What numbers will win the lottery this week' }, 'no_match'), true);
  assert.equal(db.deferred.length, 1, 'the count waits until the response is sent');
  while (db.deferred.length) await db.deferred.shift()();
  assert.equal(db.gaps.length, 1);
  assert.deepEqual(Object.keys(db.gaps[0]).sort(), ['action', 'date', 'domain', 'status']);
});

test('a database failure is reported, never thrown', async (t) => {
  withDatabase(t, { KNACKHOUND_FEEDBACK_DB: '1' }, { methods: { saveReport: async () => { throw new Error('ECONNREFUSED secret-host'); } } });
  const result = await reportOutcome({ result: 'useful', ids: [] });
  assert.equal(result.recorded, false);
  assert.doesNotMatch(JSON.stringify(result), /secret-host/);
});

test('consent is still required for task text', async (t) => {
  withDatabase(t, { KNACKHOUND_FEEDBACK_DB: '1' });
  await assert.rejects(reportOutcome({ result: 'useful', ids: [], brief: 'my task', shareBrief: true }), /consent/i);
});

test('the stats endpoint is off without a key and refuses wrong or missing keys', async (t) => {
  const db = withDatabase(t, { KNACKHOUND_FEEDBACK_DB: '1' });
  assert.equal((await get('/api/stats')).status, 404, 'no key configured');
  process.env.KNACKHOUND_STATS_KEY = 'short';
  assert.equal((await get('/api/stats', { authorization: 'Bearer short' })).status, 404, 'a short key never enables it');
  process.env.KNACKHOUND_STATS_KEY = key;
  assert.equal((await get('/api/stats')).status, 401);
  assert.equal((await get('/api/stats', { authorization: 'Bearer wrong' })).status, 401);
  assert.equal(db.reads.length, 0, 'no data is read for a wrong key');
  const ok = await get('/api/stats?days=7', { authorization: 'Bearer ' + key });
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('cache-control'), 'no-store');
  assert.equal(ok.headers.get('x-robots-tag'), 'noindex');
  assert.deepEqual(db.reads, [7]);
  assert.equal((await handleRequest(new Request('http://localhost/api/stats', { method: 'POST' }))).status, 405);
});

test('the stats endpoint clamps the window and stops guessing after 10 wrong keys', async (t) => {
  const db = withDatabase(t, { KNACKHOUND_FEEDBACK_DB: '1', KNACKHOUND_STATS_KEY: key });
  await get('/api/stats?days=99999', { authorization: 'Bearer ' + key });
  await get('/api/stats?days=-5', { authorization: 'Bearer ' + key });
  await get('/api/stats?days=abc', { authorization: 'Bearer ' + key });
  assert.deepEqual(db.reads, [365, 1, 30]);
  for (let i = 0; i < 10; i += 1) await get('/api/stats', { authorization: 'Bearer wrong' });
  assert.equal((await get('/api/stats', { authorization: 'Bearer wrong' })).status, 429);
  assert.equal((await get('/api/stats', { authorization: 'Bearer ' + key })).status, 429, 'the limit holds for everyone');
});

test('without a registered database the stats endpoint says so', async (t) => {
  withDatabase(t, { KNACKHOUND_STATS_KEY: key });
  feedback.useDatabase(null);
  const response = await get('/api/stats', { authorization: 'Bearer ' + key });
  assert.equal(response.status, 404);
});

const rows = {
  reports: [
    { day: '2026-12-09', source: 'agent', result: 'useful', status: 'ready', picked: 'a/one', rank: 1, ids: ['a/one'], offered: ['a/one', 'a/two'] },
    { day: '2026-12-09', source: 'site', result: 'unhelpful', status: 'partial', rank: null, ids: [], brief: 'plan my trip' },
    { day: '2026-12-10', source: 'agent', result: 'mixed', ids: [], offered: ['a/two'] },
  ],
  gaps: [{ day: '2026-12-10', status: 'no_match', domain: 'legal-compliance', action: 'plan', n: 12 },
    { day: '2026-12-10', status: 'partial', domain: 'unknown', action: 'unknown', n: 3 }],
  suggestions: [{ day: '2026-12-10', kind: 'skill', url: 'https://example.com/x', note: undefined }],
};

test('summarize counts by source, rating and domain, and labels small samples', () => {
  const stats = summarize(rows, { days: 30 });
  assert.equal(stats.reports.total, 3);
  assert.deepEqual(stats.reports.bySource, { agent: 2, site: 1 });
  assert.equal(stats.reports.byResult.useful, 1);
  assert.match(stats.reports.confidence, /low/i);
  assert.equal(stats.gaps.total, 15);
  assert.equal(stats.gaps.byDomain['legal-compliance'], 12);
  assert.equal(stats.sharedBriefs.length, 1);
  assert.equal(stats.sharedBriefs[0].brief, 'plan my trip');
  assert.ok(stats.insights.some((line) => /Only 3 reports/.test(line)));
  assert.equal(summarize({}).reports.total, 0);
  assert.match(summarize({}).insights[0], /No data yet/);
});

test('jsonl output is what scripts/feedback-report.js reads', () => {
  const lines = toJsonLines(rows).trim().split('\n').map((line) => JSON.parse(line));
  assert.equal(lines.length, 6);
  assert.equal(lines.find((line) => line.type === 'gap' && line.domain === 'legal-compliance').count, 12);
  assert.ok(lines.every((line) => line.date && line.day === undefined));
  assert.equal('rank' in lines[1], false, 'null fields are dropped');
  assert.equal(toJsonLines({}), '');
});
