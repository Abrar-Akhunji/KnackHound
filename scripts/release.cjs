'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const assert = require('node:assert/strict');
const { skills } = require('../registry/skills.json');
const { mayDeliver } = require('../lib/catalog-policy');
const { catalogCounts } = require('../lib/catalog-counts');
const { version } = require('../package.json');
const root = path.resolve(__dirname, '..');

// Commit the allowlist so a pack without lifecycle scripts still excludes blocked directories.
function packageFiles() {
  const dirs = skills.filter(mayDeliver).map(skill => {
    if (!/^[a-z0-9_-]+\/[a-z0-9._-]+$/i.test(skill.id) || skill.path !== 'skills/' + skill.id) {
      throw Error('Invalid package directory for ' + skill.id);
    }
    return skill.path + '/';
  });
  return [
    'bin/', 'lib/', 'client/output.js', 'registry/', ...dirs, 'resources/', 'workflows/',
    'catalog/counts.json', 'catalog/local-assets.json', 'catalog/motion-playbook.json',
    'catalog/federated/snapshot.json', 'catalog/federated/sources.json', 'catalog/search-index/',
    'models/', 'scripts/check-mcp.js', 'llms.txt', 'THIRD_PARTY_NOTICES.md',
  ];
}

// A reproducible engine and catalog revision works in source archives without .git.
function releaseInfo(counts = catalogCounts()) {
  const hash = createHash('sha256');
  const files = [
    'package-lock.json', 'client/output.js', 'catalog/search-index/index.json',
    'catalog/local-assets.json', 'catalog/federated/snapshot.json', 'catalog/motion-playbook.json',
    'models/potion-base-8M/manifest.json',
    ...['bin', 'lib', 'workflows', 'registry'].flatMap(dir => fs.readdirSync(path.join(root, dir))
      .filter(name => /\.(js|json)$/.test(name)).map(name => dir + '/' + name)),
    ...skills.map(s => s.path + '/SOURCE.json'),
  ];
  for (const file of files.sort()) {
    hash.update(file).update('\0').update(fs.readFileSync(path.join(root, file))).update('\0');
  }
  return { version, revision: hash.digest('hex').slice(0, 12),
    curated: counts.curated.total, curatedDeliverable: counts.curated.deliverable,
    deliverable: counts.deliverable, community: counts.federated.deliverable, indexed: counts.indexed,
    resources: counts.resources, motion: counts.motion, domains: counts.domains };
}

function checkRelease() {
  const { curatedInventory } = require('../lib/curated-assets');
  for (const skill of skills.filter(s => s.origin !== 'upstream' && mayDeliver(s))) {
    const inventory = curatedInventory(root, skill.id);
    assert.equal(skill.files, inventory.files.length + 1, 'Unexpected local skill files: ' + skill.id);
    for (const file of inventory.files) inventory.read(file);
  }
  for (const dir of [root, path.join(root, 'site')]) {
    const pkg = require(path.join(dir, 'package.json'));
    const lock = require(path.join(dir, 'package-lock.json'));
    assert.deepEqual(pkg.engines, lock.packages[''].engines, 'Node engine drift in ' + dir);
    assert.deepEqual(pkg.dependencies, lock.packages[''].dependencies, 'Dependency drift in ' + dir);
    for (const value of [pkg.version, lock.version, lock.packages[''].version]) {
      assert.equal(value, version, 'Release version drift in ' + dir);
    }
  }
  assert.deepEqual(require('../package.json').files, packageFiles(), 'Stale npm allowlist. Run npm run docs.');
  assert.deepEqual(require('../catalog/counts.json'), releaseInfo(), 'Stale release metadata. Run npm run docs.');
  assert.ok(require('../lib/hybrid-search').indexStatus().fresh, 'Stale search index. Run npm run build:index.');
}

module.exports = { packageFiles, releaseInfo, checkRelease };
