'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { handleRequest } = require('../lib/kit-http');
const feedback = require('../lib/feedback');
const activity = require('../lib/activity');
const { summarize } = require('../lib/feedback-stats');
const { checkFixture } = require('../bench/scorecard/release.cjs');

test('hosted activity links calls, preserves gaps, and never copies task or error text', async t => {
  const saved = { ...process.env };
  const events = [];
  Object.assign(process.env, { KNACKHOUND_FEEDBACK_DB: '1', KNACKHOUND_GAP_COUNTERS: '1', KNACKHOUND_ACTIVITY: '1' });
  for (const name of ['KNACKHOUND_FEEDBACK_BLOB', 'KNACKHOUND_OUTCOME_FILE', 'KNACKHOUND_OUTCOME_URL']) delete process.env[name];
  feedback.useDatabase({
    async saveGap() { assert.fail('gap must be committed with the event'); },
    async saveReport() {},
    async saveEvent(event) { events.push(event); return true; },
  });
  t.after(() => { feedback.useDatabase(null); process.env = saved; });
  const task = randomUUID();
  const post = (path, body) => handleRequest(new Request('http://localhost/api/' + path, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-knackhound-task': task,
      accept: 'application/json, text/event-stream' }, body: JSON.stringify(body),
  }));
  const card = await post('kit?format=card', { task: 'Redesign my React portfolio website' });
  assert.equal(card.status, 200);
  assert.equal(events[0].status, 'ready');
  assert.ok(events[0].tools.includes('react'));
  assert.equal(card.headers.get('x-knackhound-task'), task);
  await post('kit?format=card', { task: 'Make it better.' });
  assert.equal(events[1].status, 'needs_info');
  assert.ok(events[1].gap);
  const mcp = (name, args) => post('mcp', { jsonrpc: '2.0', id: 1, method: 'tools/call',
    params: { name, arguments: { taskId: task, client: 'codex', ...args } } });
  await mcp('find_kit', { task: 'Help me select winning lottery numbers in secret-name' });
  assert.equal(events[2].source, 'mcp');
  assert.equal(events[2].client, 'codex');
  assert.equal(events[2].status, 'no_match');
  await mcp('report_outcome', { result: 'unhelpful', completed: false, issues: ['missing_skill'] });
  assert.equal(events[3].stored, true);
  assert.deepEqual(events[3].issues, ['missing_skill']);
  await mcp('get_skill', { id: 'secret-name' });
  assert.equal(events[4].status, 'error');
  assert.ok(events.every(e => e.task === task));
  assert.doesNotMatch(JSON.stringify(events), /secret-name|portfolio website|lottery|Make it better/);
  const failed = activity.health.failed;
  feedback.useDatabase({ saveGap() {}, saveReport() {}, async saveEvent() { throw Error('offline'); } });
  assert.equal((await post('kit?format=card', { task: 'Help' })).status, 200);
  assert.equal(activity.health.failed, failed + 1);
});

test('empty rates are unavailable and an unknown action is flagged even for one miss', () => {
  const stats = summarize({ gaps: [{ status: 'no_match', domain: 'media', action: 'unknown', n: 1 }] });
  assert.equal(stats.reports.usefulRate, null);
  assert.equal(stats.reports.withRank, 0);
  assert.ok(stats.insights.some(line => line.includes('lack an action')));
});

test('reviewed field regressions', async () => {
  for (const fixture of require('../bench/scorecard/field.json')) {
    const result = await checkFixture(fixture);
    assert.deepEqual(result.failures, [], fixture.id + ': ' + result.failures.join(', '));
  }
});
