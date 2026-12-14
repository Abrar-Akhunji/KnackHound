'use strict';

// Release fixtures: properties that must hold for every release (zero tolerance).
//   node bench/scorecard/release.cjs           print a pass/fail table
//   require('./release.cjs').checkFixtures()  used by tests/release-fixtures.test.cjs

const path = require('node:path');
const root = path.join(__dirname, '..', '..');
const { fixtures } = require('./release-fixtures.json');
const { findKitCards } = require(path.join(root, 'lib', 'kit-cards.js'));
const { handoffFor } = require(path.join(root, 'lib', 'kit-delivery.js'));
const { skillToolsFor } = require(path.join(root, 'lib', 'task-kit.js'));

const jsDependent = new Set(['react', 'nextjs', 'vue', 'angular', 'svelte', 'motion', 'framer-motion', 'gsap', 'threejs',
  'javascript', 'typescript', 'lottie', 'anime', 'react-native', 'expo']);

function returned(card) {
  return [...new Set([
    ...(card.skills || []).map(({ id }) => id),
    ...(card.candidates || []).map(({ id }) => id),
    ...(card.alternatives || []).flatMap(({ skills }) => skills || []),
  ])];
}

async function checkFixture(fixture) {
  const failures = [];
  const card = findKitCards({ task: fixture.brief });
  const ids = returned(card);
  if (!fixture.outcome.includes(card.outcome)) failures.push(`outcome ${card.outcome}, expected ${fixture.outcome.join(' or ')}`);
  for (const constraint of fixture.constraints || []) {
    if (!(card.constraints || []).includes(constraint)) failures.push(`constraint ${constraint} not detected`);
  }
  for (const pattern of fixture.forbid || []) {
    const hit = ids.find((id) => new RegExp(pattern, 'i').test(id));
    if (hit) failures.push(`returned forbidden ${hit}`);
  }
  if (fixture.requireAny && !fixture.requireAny.some((pattern) => ids.some((id) => new RegExp(pattern, 'i').test(id)))) {
    failures.push('no returned item matches ' + fixture.requireAny.join(' | '));
  }
  if (fixture.cssOnly) {
    for (const id of ids) {
      const conflict = skillToolsFor(id).filter((tool) => jsDependent.has(tool));
      if (conflict.length) failures.push(`${id} needs ${conflict.join(', ')} in a CSS-only brief`);
    }
  }
  if (fixture.noCandidates && (card.candidates?.length || card.skills?.length)) failures.push('returned items for a brief that needs clarification');
  if (fixture.outcome.includes('needs_info') && card.outcome === 'needs_info' && !card.question) failures.push('needs_info without a question');
  if (fixture.partialMustDisclose && card.outcome !== 'verified_fit') {
    const term = fixture.partialMustDisclose;
    for (const candidate of card.candidates || []) {
      if (!(candidate.covers || []).includes(term) && !(candidate.missing || []).includes(term)) {
        failures.push(`candidate ${candidate.id} does not disclose whether it covers ${term}`);
      }
    }
  }
  const text = await handoffFor({ task: fixture.brief });
  const briefAt = text.indexOf(fixture.brief);
  if (briefAt < 0) failures.push('handoff drops the verbatim brief');
  else if (briefAt > 120) failures.push('handoff does not put the brief first');
  for (const phrase of fixture.preserve || []) {
    if (!text.includes(phrase)) failures.push(`handoff drops "${phrase}"`);
  }
  for (const constraint of card.constraints || []) {
    if (!text.includes(constraint)) failures.push(`handoff drops constraint ${constraint}`);
  }
  return { id: fixture.id, family: fixture.family, lang: fixture.lang, outcome: card.outcome, failures };
}

async function checkFixtures() {
  const results = [];
  for (const fixture of fixtures) results.push(await checkFixture(fixture));
  return results;
}

if (require.main === module) {
  checkFixtures().then((results) => {
    for (const r of results) console.log(`${r.failures.length ? 'FAIL' : 'pass'}  ${r.id.padEnd(28)} ${String(r.outcome).padEnd(16)} ${r.failures.join('; ')}`);
    const failed = results.filter((r) => r.failures.length).length;
    for (const key of ['family', 'lang']) {
      const groups = [...new Set(results.map((r) => r[key]))].sort();
      console.log('\nBy ' + (key === 'lang' ? 'language' : key) + ': ' + groups.map((group) => {
        const rows = results.filter((r) => r[key] === group);
        return `${group} ${rows.filter((r) => !r.failures.length).length}/${rows.length}`;
      }).join(' · '));
    }
    console.log(`\n${results.length - failed}/${results.length} release fixtures pass.`);
    if (failed) process.exitCode = 1;
  });
}

module.exports = { checkFixture, checkFixtures, returned };
