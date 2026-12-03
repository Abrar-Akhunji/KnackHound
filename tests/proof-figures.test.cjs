'use strict';

// Every ratio the homepage displays must reproduce from its own record, and the frozen snapshot
// must say when it was recorded and whether it matches the current router.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { checkRatio, frozenFigures, ratios } = require('../lib/proof-figures');
const { catalogCounts } = require('../lib/catalog-counts');

const root = path.join(__dirname, '..');

test('every displayed benchmark ratio reproduces from its count and total', () => {
  const figures = frozenFigures(require('../bench/final.json'), require('../bench/final.meta.json'));
  const all = ratios(figures);
  assert.ok(all.length >= 12);
  for (const { path: at, value } of all) assert.ok(checkRatio(value), `${at}: ${value.count}/${value.total} is not ${value.percent}%`);
  assert.match(figures.label, figures.routerMatches ? /current router/ : /recorded \d{4}-\d{2}-\d{2} .*earlier router/);
});

test('the benchmark section never renders a percentage where a count belongs', () => {
  const source = fs.readFileSync(path.join(root, 'site/components/home/BenchmarksSection.tsx'), 'utf8');
  assert.doesNotMatch(source, /\.percent\}\s*\/\s*\{/);
  assert.doesNotMatch(source, /\{[^}]*\.(?:before|after)\}\/\{frozen\.(?:totalBriefs|briefs)\}/);
  assert.doesNotMatch(source, /\b(?:188|192|1,567|1567)\b/, 'catalog counts must come from data, not literals');
});

test('client-side counts match the catalog and no component hard-codes a skill count', () => {
  const counts = catalogCounts();
  const file = JSON.parse(fs.readFileSync(path.join(root, 'catalog/counts.json'), 'utf8'));
  assert.equal(file.curated, counts.curated.total);
  assert.equal(file.deliverable, counts.deliverable);
  const offenders = [];
  for (const dir of ['site/components', 'site/app']) {
    for (const file of fs.readdirSync(path.join(root, dir), { recursive: true })) {
      if (!/\.tsx?$/.test(file)) continue;
      const text = fs.readFileSync(path.join(root, dir, file), 'utf8');
      if (/\b\d{3,4}\s+(?:curated|community|deliverable|verified)\s+(?:community\s+)?skills\b/i.test(text)) offenders.push(path.join(dir, file));
    }
  }
  assert.deepEqual(offenders, []);
});
