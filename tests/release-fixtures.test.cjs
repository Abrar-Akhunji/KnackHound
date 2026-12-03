'use strict';

// Zero-tolerance release properties (bench/scorecard/release-fixtures.json): outcomes, detected
// constraints, no conflicting or filler candidates, and a handoff that keeps the verbatim brief.
const test = require('node:test');
const assert = require('node:assert/strict');
const { checkFixtures } = require('../bench/scorecard/release.cjs');

test('every release fixture holds: outcome, constraints, candidates and handoff fidelity', async () => {
  const failed = (await checkFixtures()).filter(({ failures }) => failures.length);
  assert.deepEqual(failed.map(({ id, failures }) => id + ': ' + failures.join('; ')), []);
});
