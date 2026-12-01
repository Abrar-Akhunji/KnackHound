'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { installFederated, installName, sourceFile } = require('../lib/skill-install');
const { listFederated, readSnapshot } = require('../lib/federation');

const temp = (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'knackhound-add-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
};
const deliverable = listFederated()[0];
const metadataOnly = readSnapshot().entries.find((entry) => entry.status === 'metadata-only');
const neverFetch = async () => { throw new Error('No network access was expected.'); };

test('install refuses unknown and metadata-only skills before touching the disk', async (t) => {
  const outRoot = path.join(temp(t), '.agents', 'skills');
  await assert.rejects(installFederated('federated/nobody/nothing/missing', { outRoot, fetchImpl: neverFetch }), /Unknown skill/);
  await assert.rejects(installFederated(metadataOnly.id, { outRoot, fetchImpl: neverFetch }), /cannot be installed/);
  assert.equal(fs.existsSync(outRoot), false);
});

test('install never follows a symlinked destination or replaces a folder it did not write', async (t) => {
  const outRoot = path.join(temp(t), '.agents', 'skills');
  fs.mkdirSync(outRoot, { recursive: true });
  const name = installName(deliverable.id);
  const elsewhere = temp(t);
  fs.symlinkSync(elsewhere, path.join(outRoot, name));
  await assert.rejects(installFederated(deliverable.id, { outRoot, force: true, fetchImpl: neverFetch }), /symlink/);
  fs.unlinkSync(path.join(outRoot, name));

  fs.mkdirSync(path.join(outRoot, name));
  fs.writeFileSync(path.join(outRoot, name, 'SKILL.md'), 'user-owned');
  await assert.rejects(installFederated(deliverable.id, { outRoot, fetchImpl: neverFetch }), /already exists/);
  await assert.rejects(installFederated(deliverable.id, { outRoot, force: true, fetchImpl: neverFetch }), /not installed by KnackHound/);
  fs.writeFileSync(path.join(outRoot, name, sourceFile), JSON.stringify({ id: 'federated/other/skill/x' }));
  await assert.rejects(installFederated(deliverable.id, { outRoot, force: true, fetchImpl: neverFetch }), /not installed by KnackHound/);
  assert.equal(fs.readFileSync(path.join(outRoot, name, 'SKILL.md'), 'utf8'), 'user-owned');
});

test('install folder names are restricted to safe slugs', () => {
  assert.equal(installName('federated/a/b/writing-linkedin-posts'), 'writing-linkedin-posts');
  assert.throws(() => installName('federated/a/b/..'), /safe folder name/);
  assert.throws(() => installName('federated/a/b/Has Space'), /safe folder name/);
});

test('install writes checksum-verified upstream content only', async (t) => {
  // The pinned bytes are fetched through the same verified reader as get_skill; a server that
  // returns anything else is rejected and nothing is written.
  const outRoot = path.join(temp(t), '.agents', 'skills');
  const tampered = async () => new Response('tampered instructions', { status: 200 });
  await assert.rejects(installFederated(deliverable.id, { outRoot, fetchImpl: tampered }), /checksum/);
  assert.equal(fs.existsSync(path.join(outRoot, installName(deliverable.id))), false);
});
