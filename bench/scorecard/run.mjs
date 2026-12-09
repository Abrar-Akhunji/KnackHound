#!/usr/bin/env node
// Balanced routing scorecard over bench/scorecard/briefs.json.
//
//   node bench/scorecard/run.mjs                      print the scorecard
//   node bench/scorecard/run.mjs --json out.json      also write full results
//   node bench/scorecard/run.mjs --check              fail if worse than baseline.json
//   node bench/scorecard/run.mjs --write-baseline     record the current scorecard as the baseline
//   node bench/scorecard/run.mjs --split tune         score one split only
//   node bench/scorecard/run.mjs --failures tune      list failing tune briefs (never test)
//   node bench/scorecard/run.mjs --suite universal    everyday and non-developer briefs (universal.json),
//                                                     with its own baseline (universal-baseline.json)
//
// It scores the find_kit card an agent receives, in reading order: selected skills,
// then candidates, then alternative kits. Splits come from a hash of the brief text.

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..', '..');
const { findKitCards } = require(path.join(root, 'lib', 'kit-cards.js'));
const { listFederated } = require(path.join(root, 'lib', 'federation.js'));
const { mayDeliver } = require(path.join(root, 'lib', 'catalog-policy.js'));
const { skills } = require(path.join(root, 'registry', 'skills.json'));

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const value = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const suite = value('--suite') || 'core';
if (!['core', 'universal'].includes(suite)) {
  console.error('Unknown suite ' + suite + '. Use core or universal.');
  process.exit(2);
}
const universal = suite === 'universal';
const baselinePath = path.join(here, universal ? 'universal-baseline.json' : 'baseline.json');
const { groups } = JSON.parse(readFileSync(path.join(here, universal ? 'universal.json' : 'briefs.json'), 'utf8'));

const splitOf = (text) => (createHash('sha256').update(text).digest()[0] % 2 ? 'test' : 'tune');
const routable = [...skills.filter(mayDeliver).map(({ id }) => id), ...listFederated().map(({ id }) => id)];

// Gold that no routable skill can satisfy is a labeling error, not a routing failure.
const unreachable = groups.flatMap((group) => group.accept.filter((pattern) =>
  !routable.some((id) => new RegExp(pattern, 'i').test(id))).map((pattern) => group.topic + ': ' + pattern));
// The universal suite labels briefs for areas the catalog does not cover yet. A group none of whose
// patterns is reachable is a coverage gap: it is still scored (users still send those briefs) and listed.
const pending = universal ? groups.filter((group) => group.expect === 'match' &&
  !group.accept.some((pattern) => routable.some((id) => new RegExp(pattern, 'i').test(id)))).map(({ topic }) => topic) : [];
if (unreachable.length && !universal) {
  console.error('Gold patterns match no routable skill:\n  ' + unreachable.join('\n  '));
  process.exit(2);
}

function returned(card) {
  const ordered = [
    ...(card.skills || []).map(({ id }) => id),
    ...(card.candidates || []).map(({ id }) => id),
    ...(card.alternatives || []).flatMap(({ skills: alt }) => alt || []),
  ];
  return [...new Set(ordered)];
}

function scoreBrief(group, text) {
  let card;
  try {
    card = findKitCards({ task: text });
  } catch (error) {
    return { text, area: group.area, topic: group.topic, expect: group.expect, split: splitOf(text), error: error.message };
  }
  const ids = returned(card);
  const resourceIds = (card.resources || []).map(({ id }) => id);
  const acceptsResource = (id) => (group.acceptResources || []).some((pattern) => new RegExp(pattern, 'i').test(id));
  const accepts = (id) => group.accept.some((pattern) => new RegExp(pattern, 'i').test(id));
  const forbidden = (group.forbid || []).filter((pattern) => ids.some((id) => new RegExp(pattern, 'i').test(id)));
  const selected = (card.skills || []).map(({ id }) => id);
  const ready = card.status === 'ready';
  return {
    text, area: group.area, topic: group.topic, expect: group.expect, split: splitOf(text), status: card.status,
    returned: ids.slice(0, 8),
    readyCorrect: ready && selected.some(accepts),
    acceptedReturned: ids.slice(0, 5).filter(accepts).length,
    returnedCount: Math.min(ids.length, 5),
    top1: ids.length > 0 && accepts(ids[0]),
    hit5: ids.slice(0, 5).some(accepts),
    empty: ids.length === 0,
    // Nothing at all to act on: no skill, candidate, alternative, resource, question or follow-up question.
    emptyCard: ids.length === 0 && resourceIds.length === 0 && !card.question && !card.followUp,
    resourceHit: resourceIds.some(acceptsResource),
    forbidden,
    bytes: Buffer.byteLength(JSON.stringify(card)),
  };
}

const pct = (num, den) => (den ? Math.round((1000 * num) / den) / 10 : null);
function summarize(results) {
  const match = results.filter((r) => r.expect === 'match' && !r.error);
  const none = results.filter((r) => r.expect === 'none' && !r.error);
  const ready = match.filter((r) => r.status === 'ready');
  const constrained = results.filter((r) => !r.error && groups.find((g) => g.topic === r.topic)?.forbid);
  return {
    briefs: results.length,
    errors: results.filter((r) => r.error).length,
    // Of briefs that have a fitting skill:
    top1: pct(match.filter((r) => r.top1).length, match.length),
    recallAt5: pct(match.filter((r) => r.hit5).length, match.length),
    readyCorrect: pct(match.filter((r) => r.readyCorrect).length, match.length),
    falseNoMatch: pct(match.filter((r) => !r.hit5 && r.status === 'no_match').length, match.length),
    emptyAnswers: pct(match.filter((r) => r.empty).length, match.length),
    // Of every brief: the card offered nothing to act on.
    emptyCard: pct(results.filter((r) => !r.error && r.emptyCard).length, results.filter((r) => !r.error).length),
    // Of briefs that have a fitting skill: an acceptable skill in the first five, or an acceptable resource.
    usefulAt5: pct(match.filter((r) => r.hit5 || r.resourceHit).length, match.length),
    // Confident and wrong: READY without any accepted skill selected, on either kind of brief.
    confidentWrong: pct(ready.filter((r) => !r.readyCorrect).length + none.filter((r) => r.status === 'ready').length,
      match.length + none.length),
    readyPrecision: pct(ready.filter((r) => r.readyCorrect).length, ready.length + none.filter((r) => r.status === 'ready').length),
    // Of briefs with no fitting skill:
    correctAbstain: pct(none.filter((r) => r.status !== 'ready').length, none.length),
    constraintAdherence: pct(constrained.filter((r) => !r.forbidden.length).length, constrained.length),
    // Of everything shown in the first five, the share that is acceptable: the inverse of irrelevant inclusions.
    returnedPrecision: pct(match.reduce((sum, r) => sum + r.acceptedReturned, 0), match.reduce((sum, r) => sum + r.returnedCount, 0)),
    // Items shown for briefs nothing fits; lower means less filler to sort through.
    itemsOnNoFit: none.length ? Math.round(10 * none.reduce((sum, r) => sum + r.returnedCount, 0) / none.length) / 10 : null,
    medianBytes: results.map((r) => r.bytes || 0).sort((a, b) => a - b)[Math.floor(results.length / 2)],
  };
}

const onlySplit = value('--split');
const results = groups.flatMap((group) => group.briefs.map((text) => scoreBrief(group, text)))
  .filter((r) => !onlySplit || r.split === onlySplit);
const bySplit = Object.fromEntries(['tune', 'test'].map((split) => [split, summarize(results.filter((r) => r.split === split))]));
const byArea = Object.fromEntries([...new Set(results.map((r) => r.area))].map((area) =>
  [area, summarize(results.filter((r) => r.area === area))]));
const scorecard = { all: summarize(results), ...bySplit, byArea };

const metrics = ['top1', 'recallAt5', 'readyCorrect', 'falseNoMatch', 'confidentWrong', 'readyPrecision', 'correctAbstain', 'constraintAdherence', 'returnedPrecision',
  ...(universal ? ['usefulAt5', 'emptyCard'] : [])];
const lowerIsBetter = new Set(['falseNoMatch', 'confidentWrong', 'emptyCard']);
const row = (name, s) => '| ' + name + ' | ' + s.briefs + ' | ' + metrics.filter((m) => m !== 'returnedPrecision').map((m) => (s[m] === null ? '–' : s[m] + '%')).join(' | ') + ' |';
const header = '| Slice | Briefs | Top-1 | Recall@5 | READY correct | False NO_MATCH ↓ | Confident wrong ↓ | READY precision | Correct abstain | Constraints |' +
  (universal ? ' Useful@5 | Empty card ↓ |' : '') + '\n| :-- | --: | --: | --: | --: | --: | --: | --: | --: | --: |' + (universal ? ' --: | --: |' : '');
const table = [header, row('all', scorecard.all), row('tune', scorecard.tune), row('test', scorecard.test),
  ...Object.entries(byArea).map(([area, s]) => row(area, s))].join('\n');
console.log(table);
console.log('\nReturned precision (top five) ' + scorecard.all.returnedPrecision + '%. Items shown on no-fit briefs ' +
  scorecard.all.itemsOnNoFit + '. Median card size ' + scorecard.all.medianBytes + ' bytes. Errors ' + scorecard.all.errors + '.');
if (pending.length) console.log('Coverage gaps (no routable skill matches the labels yet): ' + pending.join(', ') + '.');

const failuresSplit = value('--failures');
if (failuresSplit) {
  if (failuresSplit !== 'tune') {
    console.error('Only tune failures are listed. Test briefs stay unread so the test split remains a fair measurement.');
    process.exit(2);
  }
  for (const r of results.filter((x) => x.split === 'tune' && (x.expect === 'match' ? !x.top1 : x.status === 'ready'))) {
    console.log(`\n[${r.topic}] ${r.status} ${r.text}\n   → ${r.returned.slice(0, 5).join(', ') || '(nothing)'}`);
  }
}

if (value('--json')) writeFileSync(value('--json'), JSON.stringify({ scorecard, results }, null, 2) + '\n');
if (flag('--write-baseline')) {
  writeFileSync(baselinePath, JSON.stringify({ recordedAt: new Date().toISOString().slice(0, 10), all: scorecard.all,
    ...(universal ? { pending, byArea } : {}) }, null, 2) + '\n');
  console.log('Baseline written to bench/scorecard/' + path.basename(baselinePath) + '.');
}
if (flag('--check')) {
  const baseline = JSON.parse(readFileSync(baselinePath, 'utf8')).all;
  const tolerance = 1.0; // percentage points; smaller moves are within run-to-run catalog noise
  const regressions = metrics.filter((m) => baseline[m] !== null && scorecard.all[m] !== null &&
    (lowerIsBetter.has(m) ? scorecard.all[m] - baseline[m] : baseline[m] - scorecard.all[m]) > tolerance)
    .map((m) => `${m}: ${baseline[m]}% → ${scorecard.all[m]}%`);
  if (scorecard.all.errors) regressions.push(scorecard.all.errors + ' briefs raised errors');
  if (regressions.length) {
    console.error('\nScorecard regressed against baseline:\n  ' + regressions.join('\n  '));
    process.exit(1);
  }
  console.log('\nNo regression against baseline (tolerance ' + tolerance + ' points).');
}
