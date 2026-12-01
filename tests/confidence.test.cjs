const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { findKit } = require('../lib/task-kit');

const skillIds = (kit) => kit.skills.map(({ id }) => id);

test('a wording-only match is never READY', () => {
  const kit = findKit({ task: 'Add Stripe subscription billing to my Next.js app' });
  assert.notEqual(kit.status, 'ready');
  assert.ok(!skillIds(kit).some((id) => /animation/.test(id)));
});

test('a named technology must be covered by a selected skill, not only a link', () => {
  const kit = findKit({ task: 'Set up Redis caching for my API sessions' });
  assert.notEqual(kit.status, 'ready');
  assert.ok(!skillIds(kit).includes('backend-api/neon-auth'));
});

test('stack-agnostic process workflows stay READY for any stack', () => {
  const kit = findKit({ task: 'Fix flaky Playwright end-to-end tests in CI' });
  assert.equal(kit.status, 'ready');
  assert.ok(skillIds(kit).includes('engineering-ops/systematic-debugging'));
});

test('a review brief keeps read-only infrastructure review skills', () => {
  const kit = findKit({ task: 'Review our Terraform modules for drift and unsafe defaults before apply' });
  assert.equal(kit.status, 'ready');
  assert.ok(skillIds(kit).includes('federated/notharshhaa/devops-skills/terraform-review'));
});

test('a non-ready kit lists a bounded shortlist for the agent to choose from', () => {
  const kit = findKit({ task: 'Add Google OAuth sign-in to my Neon-backed app' });
  assert.notEqual(kit.status, 'ready');
  assert.ok(kit.candidates.length <= 5);
  assert.ok(kit.candidates.some(({ id }) => id === 'backend-api/neon-auth'));
  assert.equal(findKit({ task: 'Book me a flight to Lisbon next Friday' }).candidates, undefined);
});

test('open-world benchmark has no confidently wrong answer on the tune split', () => {
  const out = execFileSync(process.execPath, [path.join(__dirname, '../bench/adversarial/run.mjs'), '--split', 'tune']);
  assert.equal(JSON.parse(out).confidentWrong, 0);
});
