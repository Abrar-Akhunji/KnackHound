'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { outOfScope, scopeOf } = require('../lib/skill-scope');
const { findKit } = require('../lib/task-kit');
const { findKitCards } = require('../lib/kit-cards');
const { skills } = require('../registry/skills.json');

const returned = (card) => [
  ...(card.skills || []).map(({ id }) => id),
  ...(card.candidates || []).map(({ id }) => id),
  ...(card.alternatives || []).flatMap(({ skills: alt }) => alt || []),
];

test('a stack-scoped skill needs its stack in the brief', () => {
  assert.equal(outOfScope('engineering-ops/quarkus-verification', 'Deploy my web app to Azure App Service'), true);
  assert.equal(outOfScope('engineering-ops/quarkus-verification', 'Run the verification loop on our Quarkus service'), false);
  assert.equal(outOfScope('mobile/swiftui-patterns', 'Improve the Largest Contentful Paint on our Next.js homepage'), true);
  assert.equal(outOfScope('mobile/swiftui-patterns', 'Build an iOS onboarding flow in SwiftUI'), false);
  assert.equal(outOfScope('legal-compliance/customs-trade-compliance', 'Write a README for my open source CLI'), true);
  assert.equal(outOfScope('legal-compliance/customs-trade-compliance', 'Classify these goods under the HTS tariff schedule'), false);
});

test('a plain import statement does not put the customs skill in scope', () => {
  assert.equal(outOfScope('legal-compliance/customs-trade-compliance', 'Remove unused imports and exports from this module'), true);
});

test('only vendored scoped skills carry a scope; general skills never do', () => {
  assert.equal(scopeOf('engineering-ops/test-driven-development'), null);
  assert.equal(scopeOf('careers-writing/article-writing'), null);
  const scoped = skills.filter(({ id }) => scopeOf(id)).map(({ id }) => id);
  assert.ok(scoped.length > 50);
  assert.ok(scoped.every((id) => !id.startsWith('orchestrator/')));
});

test('out-of-scope skills never reach a card', () => {
  for (const [task, banned] of [
    ['Deploy my web app to Azure App Service', /(?:quarkus|springboot|django|laravel|rails)-/],
    ['Write a README for my open source CLI', /customs-trade-compliance/],
    ['Threat model our new payments microservice', /(?:quarkus|springboot)-/],
    ['Our Core Web Vitals are bad, fix the LCP', /swiftui-patterns/],
  ]) {
    const ids = returned(findKitCards({ task }));
    assert.ok(!ids.some((id) => banned.test(id)), task + ' returned ' + ids.join(', '));
  }
});

test('a scoped skill is offered when the brief names its stack', () => {
  const kit = findKit({ task: 'Write a Ruby on Rails app with Hotwire' });
  const ids = [...(kit.skills || []).map(({ id }) => id), ...(kit.candidates || []).map(({ id }) => id)];
  assert.ok(ids.includes('backend-api/rails-patterns'), ids.join(', '));
});
