'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { embed, tokenize } = require('../lib/embedder');
const { search, indexStatus, analyze, coversRareTerms } = require('../lib/hybrid-search');
const { findKit } = require('../lib/task-kit');
const reference = require('./fixtures/model2vec-reference.json');

const cosine = (a, b) => a.reduce((sum, value, index) => sum + value * b[index], 0);

test('the JavaScript encoder reproduces model2vec tokens and embeddings', () => {
  for (const { text, ids, vector } of reference.cases) {
    assert.deepEqual(tokenize(text), ids, text);
    assert.ok(cosine(Array.from(embed(text)), vector) > 0.9999, text);
  }
  assert.ok(embed('   ').every((value) => value === 0));
});

test('the bundled search index is fresh for the current catalog', () => {
  assert.equal(indexStatus().fresh, true);
});

test('analysis keeps technology names intact', () => {
  assert.deepEqual(analyze('Next.js k8s Kubernetes PDFs Redis'), ['nextjs', 'kubernetes', 'kubernetes', 'pdf', 'redis']);
});

test('hybrid retrieval finds specialists that keyword routing missed', () => {
  const top = (query) => search(query, { limit: 5 }).map(({ id }) => id);
  assert.ok(top('Audit my web app for XSS vulnerabilities').some((id) => /security|owasp|input-validation/.test(id)));
  assert.ok(top('Set up a Kubernetes deployment with Helm').some((id) => /k8s|helm|kubernetes/.test(id)));
  assert.ok(top('Merge these PDFs and extract the tables').some((id) => id === 'federated/anthropics/skills/pdf'));
  assert.ok(top('Build a Flutter login screen').slice(0, 3).every((id) => /flutter/.test(id)));
  // Lexical neighbours (a web signup-page generator) may reach raw search, never the card.
  assert.ok(findKit({ task: 'Build a Flutter login screen' }).candidates.every(({ id }) => /flutter/.test(id)));
  assert.ok(search('Give me a recipe for vegan lasagna', { limit: 5 }).every(({ cosine: value }) => value < 0.4));
});

test('rare-term coverage identifies specialists that address the brief', () => {
  assert.equal(coversRareTerms('Create a STRIDE threat model for our banking app', 'federated/hayatelin/devsecops-skills/threat-model'), true);
  assert.equal(coversRareTerms('Create a STRIDE threat model for our banking app', 'engineering-ops/code-review'), false);
});

test('a brief without a curated route gets gated catalog candidates instead of nothing', () => {
  // No curated or verified route does ArgoCD setup; the Kubernetes and GitOps specialists are offered.
  const kit = findKit({ task: 'Set up ArgoCD for our Kubernetes cluster' });
  assert.notEqual(kit.status, 'ready');
  assert.ok(kit.candidates.length > 0 && kit.candidates.length <= 5);
  assert.ok(kit.candidates.some(({ id }) => /gitops|k8s|kubernetes/.test(id)));
  assert.ok(kit.candidates.every(({ id, reason, license }) => id && reason && license));
});

test('a route that does different work from the brief is withheld, not asserted', () => {
  const kit = findKit({ task: 'Audit my web app for XSS vulnerabilities' });
  assert.notEqual(kit.status, 'ready');
  assert.ok(kit.candidates.some(({ id }) => /security|owasp|input-validation/.test(id)));
});

test('a closer specialist joins a matching route as a labelled addition', () => {
  const kit = findKit({ task: 'Deploy my web app to Azure App Service' });
  assert.equal(kit.status, 'ready');
  const added = kit.skills.filter(({ reason }) => reason.startsWith('Closer specialist for this brief.'));
  assert.equal(added.length, 1);
  assert.match(added[0].id, /^federated\/microsoft\/azure-skills\//);
  assert.ok(!kit.skills[0].reason.startsWith('Closer specialist'));
});

test('an explicit workflow from the caller is never withheld', () => {
  const kit = findKit({ task: 'Help with my portfolio in React, with hover animations. Only free resources.', workflow: 'web-redesign' });
  assert.equal(kit.status, 'ready');
});

test('constraints gate hybrid candidates and out-of-scope briefs get none', () => {
  for (const task of ['Scrape product prices from Amazon without Apify', 'Scrape product prices from Amazon. Do not use Apify.']) {
    const kit = findKit({ task });
    assert.ok([...(kit.candidates || []), ...(kit.skills || [])].every(({ id }) => !/apify/.test(id)), task);
  }
  // Lowercase phrases are not product names and exclude nothing.
  assert.ok(findKit({ task: 'Refactor this without writing code changes' }).candidates?.length > 0);
  assert.equal(findKit({ task: 'Give me a recipe for vegan lasagna' }).candidates, undefined);
});

test('catalog counts reconcile with the search index and the rank stays bounded', () => {
  const { catalogCounts } = require('../lib/catalog-counts');
  const { documents } = require('../lib/hybrid-search');
  const counts = catalogCounts();
  const docs = documents();
  assert.equal(counts.deliverable, docs.length);
  assert.equal(counts.indexed, counts.curated.total + counts.federated.indexed);
  assert.ok(docs.every(({ rank }) => rank >= 0 && rank <= 1));
});

test('rank treats missing signals as neutral and penalizes archived repositories', () => {
  const { rankSkill } = require('../lib/skill-rank');
  const entry = { id: 'federated/a/b/c', status: 'approved', reviewTier: 'auto-verified', trustScore: 80,
    validity: { checks: { a: true, b: true } }, quality: { points: 4, maxPoints: 4 }, upstream: { repo: 'a/b' } };
  const now = Date.parse('2026-12-01');
  const unknown = rankSkill(entry, { repos: {}, usageSignals: {}, now });
  assert.equal(unknown.components.recency, 0.5);
  assert.equal(unknown.components.popularity, 0.5);
  const fresh = rankSkill(entry, { repos: { 'a/b': { stars: 5000, pushedAt: '2026-11-20', archived: false } }, usageSignals: {}, now });
  const archived = rankSkill(entry, { repos: { 'a/b': { stars: 5000, pushedAt: '2026-11-20', archived: true } }, usageSignals: {}, now });
  assert.ok(fresh.rank > unknown.rank && archived.rank < fresh.rank);
  // Two reports barely move the usage component; it is shrunk towards neutral.
  const few = rankSkill(entry, { repos: {}, usageSignals: { 'federated/a/b/c': { useful: 2 } }, now });
  assert.ok(few.components.usage < 0.6);
});

test('a non-ready kit with candidates stays inside the 2 KiB first-response budget', () => {
  for (const task of [
    'Edit my interview video in DaVinci Resolve Studio. I need the Resolve timeline as the deliverable.',
    'Set up ArgoCD for our Kubernetes cluster',
    'Add Stripe subscription billing to my Next.js app',
  ]) {
    const kit = findKit({ task });
    assert.notEqual(kit.status, 'ready', task);
    assert.ok(Buffer.byteLength(JSON.stringify(kit)) < 2048, task);
    assert.ok(kit.candidates?.length >= 1, task);
  }
});

test('a review brief gets a reviewer, not a scaffolder that shares its stack', () => {
  const kit = findKit({ task: 'Review my Helm chart and Kubernetes manifests for security issues' });
  assert.equal(kit.status, 'ready');
  assert.ok(kit.skills.some(({ id }) => /devops-skills\/(?:k8s|security)-review/.test(id)), kit.skills.map(({ id }) => id).join(', '));
});

test('a design specialist joins a visual route instead of withholding it', () => {
  const kit = findKit({ task: 'Design a festival poster using only free resources' });
  assert.equal(kit.status, 'ready');
  const ids = kit.stages.flatMap(({ skills }) => skills);
  assert.ok(ids.includes('ui-ux/canvas-design'), ids.join(', '));
});

test('candidates naming the brief\'s most specific term come first', () => {
  const kit = findKit({ task: 'Make a quick Gradio web interface for this Python function' });
  assert.match(kit.candidates[0].id, /gradio/);
});
