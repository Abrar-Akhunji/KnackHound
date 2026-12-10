'use strict';

// Maintainer curation of federated skills: deprecated upstream stubs are hidden from routing, and
// hand-reviewed domain tags are applied (catalog/federated/domain-overrides.json).

const test = require('node:test');
const assert = require('node:assert/strict');
const federation = require('../lib/federation');
const { domains } = require('../registry/domains.json');

test('deprecated "moved elsewhere" stubs are never offered, but stay fetchable by ID', () => {
  const entries = federation.readSnapshot().entries;
  const stubs = entries.filter(federation.deprecatedStub);
  assert.equal(stubs.length, 66);
  const routable = new Set(federation.listFederated().map((entry) => entry.id));
  for (const stub of stubs) {
    assert.equal(routable.has(stub.id), false, stub.id);
    assert.equal(federation.getFederatedSkill(stub.id)?.id, stub.id);
  }
  assert.ok(routable.has('federated/kostja94/marketing-skills/copywriting'), 'real skills from the same source stay');
});

test('the stub rule only matches the upstream notice, not skills that mention deprecation', () => {
  assert.equal(federation.deprecatedStub({ description: 'Deprecated compatibility entry for Hero construction. Moved.' }), true);
  assert.equal(federation.deprecatedStub({ description: 'Find deprecated APIs and replace them.' }), false);
  assert.equal(federation.deprecatedStub({ description: 'Migrate from a deprecated compatibility layer.' }), false);
  assert.equal(federation.deprecatedStub({}), false);
});

test('reviewed domain overrides are applied to the snapshot and name real domains', () => {
  const overrides = federation.readDomainOverrides();
  const known = new Set(domains.map((domain) => domain.id));
  assert.equal(Object.keys(overrides).length, 8);
  for (const [id, { domain, was, why }] of Object.entries(overrides)) {
    assert.ok(known.has(domain), id + ' uses unknown domain ' + domain);
    assert.notEqual(domain, was, id);
    assert.ok(why, id + ' needs a reason');
    assert.equal(federation.getFederatedSkill(id)?.domain, domain, id + ' snapshot tag differs from the override');
  }
});
