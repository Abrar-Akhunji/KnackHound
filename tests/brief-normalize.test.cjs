'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeBrief, needsClarification } = require('../lib/brief-normalize');

test('ordinary English briefs are never rewritten, even with words that look Hinglish', () => {
  for (const brief of [
    'The checkout total is sometimes wrong and the page is slow.',
    'What is the best way to test this? It is flaky.',
    'Is this PR safe to merge? The diff is large.',
    'Add a door mat and a ke-value store to the shop page.',
    'Review the ka-band radar code; it is old and the api is ugly.',
  ]) {
    assert.deepEqual(normalizeBrief(brief), { routing: brief, language: 'en', changed: false }, brief);
  }
});

test('Hinglish briefs are rendered for routing and keep every negation', () => {
  const design = normalizeBrief('Mera React admin dashboard redesign karo. Blue brand rakho, contrast improve karo, sirf design chahiye; code mat badlo.');
  assert.equal(design.language, 'hinglish');
  assert.match(design.routing, /redesign my React admin dashboard/);
  assert.match(design.routing, /design only/);
  assert.match(design.routing, /do not change code/);
  assert.match(normalizeBrief('Mere Next.js app mein dark mode add karo, deploy mat karo.').routing, /add dark mode in my Next\.js app\. do not deploy\./);
});

test('only subject-free briefs ask for clarification', () => {
  for (const brief of ['Make it better.', 'Can you improve this?', 'fix it please', 'Help', 'Update it']) assert.equal(needsClarification(brief), true, brief);
  for (const brief of ['Improve the UX', 'Fix the bug', 'Make it pop', 'Improve SEO', 'Fix a memory leak']) assert.equal(needsClarification(brief), false, brief);
});
