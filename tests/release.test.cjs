'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const { skills } = require('../registry/skills.json');
const { mayDeliver } = require('../lib/catalog-policy');
const { readEntry } = require('../lib/kit-reader');
const { ensureCuratedFiles } = require('../lib/curated-assets');
const root = path.resolve(__dirname, '..');
const cli = path.join(root, 'bin/knackhound.js');
const manifest = require('../package.json');

test('verify the packed bytes, file permissions and complete member list before installation', t => {
  const { verifyArchive } = require('../scripts/check-package.cjs');
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'knackhound-archive-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'test.tgz');
  fs.mkdirSync(path.join(dir, 'package'));
  fs.writeFileSync(path.join(dir, 'package/package.json'), JSON.stringify(manifest));
  const notice = 'package/NOTICE';
  fs.writeFileSync(path.join(dir, notice), 'Example');
  const hash = require('node:crypto').createHash('sha256').update('Example').digest('hex');
  const expected = new Map([[notice, { hash, executable: false }]]);
  const check = (...members) => {
    require('tar').create({ file, cwd: dir, sync: true, gzip: true }, ['package/package.json', ...members]);
    verifyArchive(file, expected);
  };
  check(notice);
  assert.throws(() => check(), /Missing member/);
  assert.throws(() => check(notice, notice), /duplicate member/);
  fs.writeFileSync(path.join(dir, 'package/blocked'), 'Unexpected');
  assert.throws(() => check(notice, 'package/blocked'), /Unexpected or duplicate member/);
  fs.chmodSync(path.join(dir, notice), 0o755);
  assert.throws(() => check(notice), /mode mismatch/);
  fs.chmodSync(path.join(dir, notice), 0o644);
  fs.writeFileSync(path.join(dir, notice), 'Changed');
  assert.throws(() => check(notice), /Content or executable mode mismatch/);
});

test('npm explicitly allows only policy-approved curated directories even without lifecycle scripts', () => {
  assert.deepEqual(manifest.files.filter(p => p.startsWith('skills')), skills.filter(mayDeliver).map(s => s.path + '/'));
  assert.ok(!manifest.files.some(p => p.startsWith('*') || p === '.'));
});

test('blocked entries cannot trigger hydration or point users at missing instructions', async () => {
  const blocked = skills.filter(s => !mayDeliver(s));
  assert.ok(blocked.some(s => s.distribution === 'metadata-only'));
  assert.ok(blocked.some(s => s.license === 'MIT'));
  for (const skill of blocked) {
    await assert.rejects(ensureCuratedFiles(root, skill.id), /metadata-only|Verified local skill required/);
  }
  const id = blocked[0].id;
  assert.match(execFileSync(process.execPath, [cli, 'info', id], { encoding: 'utf8' }), /metadata-only/i);
  assert.equal(JSON.parse(execFileSync(process.execPath, [cli, 'info', id, '--json'])).deliverable, false);
  assert.notEqual(spawnSync(process.execPath, [cli, 'fetch', id]).status, 0);
});

test('fallback MIT notices credit the recorded source even for legacy local-original entries', () => {
  for (const [id, author] of [['orchestrator/gravitas', 'Uday Sharma'], ['ui-ux/refactoring-ui', 'wondelai'],
    ['ui-ux/linear-ui-skills', 'design-skills'], ['frontend/vercel-react-best-practices', 'vercel']]) {
    const [notice] = readEntry(root, id).notices;
    assert.ok(notice.content.includes(author), id);
    assert.match(notice.content, /Permission is hereby granted/);
    assert.doesNotMatch(notice.content, /Abrar Akhunji/);
  }
});

test('release identity is shared by CLI, catalog, site and both lockfiles', () => {
  require('../scripts/release.cjs').checkRelease();
  const info = require('../catalog/counts.json');
  const run = (...args) => execFileSync(process.execPath, [cli, ...args], { encoding: 'utf8' }).trim();
  assert.equal(run('--version'), manifest.version);
  assert.deepEqual(JSON.parse(run('stats', '--json')), info);
  assert.equal(info.version, manifest.version);
  assert.match(info.revision, /^[0-9a-f]{12}$/);
  assert.equal(info.resources, require('../registry/resources.json').resources.length);
  assert.equal(info.deliverable, info.curatedDeliverable + info.community);
  for (const dir of [root, path.join(root, 'site')]) {
    const lock = require(path.join(dir, 'package-lock.json'));
    assert.equal(lock.version, info.version);
    assert.equal(lock.packages[''].version, info.version);
    assert.equal(require(path.join(dir, 'package.json')).version, info.version);
  }
  assert.ok(fs.existsSync(path.join(root, 'site/app/api/release/route.ts')));
});
