import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { assess, loadFixtures } from '../score.mjs';

const require = createRequire(import.meta.url);
const { findKit } = require('../../lib/task-kit.js');
const { fixtureDigests } = require('../freeze.json');
const fixtures = (name, digest) => loadFixtures(fileURLToPath(new URL(`../fixtures/${name}.tsv`, import.meta.url)), digest);

async function summarize(rows) {
  let anyResults = 0;
  let allComponentsTop3Metadata = 0;
  for (const row of rows) {
    const kit = await findKit({ task: row.task });
    const shortlist = [...(kit.skills ?? []), ...(kit.candidates ?? [])];
    const skills = [...new Map(shortlist.map((skill) => [skill.id, skill])).values()].slice(0, 3);
    if (skills.length) anyResults += 1;
    if (assess(row, { status: 'no_match', skills }, new Map()).allComponents) allComponentsTop3Metadata += 1;
  }
  return { eligible: rows.length, responses: rows.length, anyResults, allComponentsTop3Metadata };
}

const original = fixtures('review', fixtureDigests.review).filter(({ id }) => id.startsWith('review-'));
const heldOut = fixtures('held-out', fixtureDigests.heldOut);
console.log(JSON.stringify({
  fixtureDigests: { review: fixtureDigests.review, heldOut: fixtureDigests.heldOut },
  originalReview: await summarize(original),
  heldOut: await summarize(heldOut),
}, null, 2));
