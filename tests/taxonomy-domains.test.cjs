'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { extractDomain } = require('../lib/atlas-taxonomy');
const { parseIntent, taskDomains } = require('../lib/intent-contract');
const { readSnapshot } = require('../lib/federation');

test('life and work entries get their own domain', () => {
  for (const [text, domain] of [
    ['Cover Letter Generator — Create personalized cover letters from a resume and job description', 'careers-writing'],
    ['QuickBooks Profit and Loss Review — how did we do last month', 'business-finance'],
    ['Tutor Skill — Interactive quiz tutor for flashcards and study guides', 'education-learning'],
    ['GDPR Note Writer — Drafts a GDPR compliance note for a privacy policy', 'legal-compliance'],
    ['Meal prep planner — weekly meal plans with nutrition targets', 'health-lifestyle'],
    ['Meta-Analysis Skill — systematic literature reviews and meta-analyses of clinical trials', 'research-science'],
    ['XLSX creation, editing, and analysis — any spreadsheet file', 'office-productivity'],
    ['Go-to-Market — plan positioning, paid ads and campaigns', 'marketing-sales'],
  ]) assert.equal(extractDomain(text), domain, text);
});

test('technical senses of everyday words stay technical', () => {
  for (const text of [
    'Data Quality And Contract Testing — data contracts and assertions for pipelines',
    'Service Reliability — error budget and SLO targets in Elastic Observability',
    'Fine-tune any HuggingFace CV / VLM model on local GPUs',
    'Diagnose Cluster Health — Diagnose a non-green Elasticsearch cluster',
    'Physics Integration — Integrate Rapier physics with Three.js',
  ]) {
    assert.ok(!['legal-compliance', 'business-finance', 'careers-writing', 'education-learning', 'health-lifestyle', 'research-science']
      .includes(extractDomain(text)), text + ' → ' + extractDomain(text));
  }
});

test('life and work domains read the header, not the body', () => {
  assert.equal(extractDomain('Deploy helper — ship a container', 'Includes recipes, a resume of steps and a tutor mode.'), 'engineering-ops');
});

test('every federated domain is a known task domain', () => {
  const known = new Set(taskDomains);
  const unknown = readSnapshot().entries.filter(({ domain }) => domain && !known.has(domain)).map(({ id }) => id);
  assert.deepEqual(unknown, []);
});

test('a host agent can state the task domain', () => {
  assert.equal(parseIntent({ task: 'Draft a cover letter', intent: { domain: 'careers-writing' } }).domain, 'careers-writing');
  assert.equal(parseIntent({ task: 'Draft a cover letter' }).domain, null);
  assert.throws(() => parseIntent({ task: 'x', intent: { domain: 'cooking' } }), /domain/);
});
