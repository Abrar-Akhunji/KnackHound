'use strict';

// Inspect real tar members, not just the packlist. Install only after verifying them.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync, spawnSync } = require('node:child_process');
const tar = require('tar');
const { skills } = require('../registry/skills.json');
const { mayDeliver, repoRoot } = require('../lib/catalog-policy');
const { curatedInventory } = require('../lib/curated-assets');
const { excluded } = require('./package-slim');
const release = require('../catalog/counts.json');

function expectedFiles() {
  const expected = new Map();
  const omitted = new Set(excluded().map(({ skill, name }) => skill + '/' + name));
  function record(name, data, mode) {
    expected.set('package/' + name, { hash: createHash('sha256').update(data).digest('hex'), executable: !!(mode & 0o111) });
  }
  for (const skill of skills.filter(mayDeliver)) {
    const inventory = curatedInventory(repoRoot, skill.id);
    const { provenance } = inventory;
    record(skill.path + '/SOURCE.json', provenance.data, provenance.mode);
    for (const file of inventory.files) {
      const name = skill.path + '/' + file;
      if (omitted.has(name)) {
        assert.ok(file !== 'SKILL.md' && !inventory.noticeFiles.includes(file), 'Cannot omit ' + name);
        continue;
      }
      const asset = inventory.read(file);
      record(name, asset.data, asset.mode);
    }
  }
  for (const name of ['LICENSE', 'README.md', 'THIRD_PARTY_NOTICES.md', ...require('../package.json').files]) {
    if (name.startsWith('skills/')) continue;
    const names = name.endsWith('/') ? fs.readdirSync(path.join(repoRoot, name), { recursive: true })
      .filter(file => !file.split(path.sep).some(part => part.startsWith('.')))
      .map(file => name + file.split(path.sep).join('/')) : [name];
    for (const file of names) {
      const full = path.join(repoRoot, file);
      const stat = fs.lstatSync(full);
      if (stat.isFile()) record(file, fs.readFileSync(full), stat.mode);
    }
  }
  return expected;
}

function verifyArchive(file, expected = expectedFiles()) {
  const remaining = new Map(expected);
  const errors = [];
  let manifest;
  tar.list({ file, strict: true, sync: true, onentry(entry) {
    const name = entry.path;
    if (entry.type !== 'File') errors.push('Unexpected tar member type: ' + name);
    if (name === 'package/package.json' && !manifest) {
      const chunks = [];
      entry.on('data', chunk => chunks.push(chunk));
      entry.on('end', () => { manifest = JSON.parse(Buffer.concat(chunks)); });
      return;
    }
    const ref = remaining.get(name);
    if (!ref) {
      errors.push('Unexpected or duplicate member: ' + name);
      return;
    }
    remaining.delete(name);
    const hash = createHash('sha256');
    entry.on('data', chunk => hash.update(chunk));
    entry.on('end', () => {
      if (hash.digest('hex') !== ref.hash || !!(entry.mode & 0o111) !== ref.executable) {
        errors.push('Content or executable mode mismatch: ' + name);
      }
    });
  } });
  for (const missing of remaining.keys()) errors.push('Missing member: ' + missing);
  assert.equal(errors.length, 0, errors.slice(0, 8).join('\n'));
  assert.deepEqual(manifest, require('../package.json'), 'Packed manifest differs from checkout');
}

function smokeTest(file, dir) {
  process.env.KNACKHOUND_CACHE = path.join(dir, 'empty-cache');
  fs.writeFileSync(path.join(dir, 'package.json'), '{"private":true}');
  execFileSync('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund', '--prefer-online', file],
    { cwd: dir, stdio: 'inherit' });
  const installed = path.join(dir, 'node_modules/knackhound');
  const cli = path.join(installed, 'bin/knackhound.js');
  if (process.platform !== 'win32') {
    const bin = path.join(dir, 'node_modules/.bin/knackhound');
    assert.equal(execFileSync(bin, ['--version'], { cwd: dir, encoding: 'utf8' }).trim(), release.version);
  }
  const run = (...args) => execFileSync(process.execPath, [cli, ...args], { cwd: dir, encoding: 'utf8' }).trim();
  assert.equal(run('--version'), release.version);
  assert.deepEqual(JSON.parse(run('stats', '--json')), release);
  assert.deepEqual(require(path.join(installed, 'lib/catalog-counts')).catalogCounts(), require('../lib/catalog-counts').catalogCounts());
  const { readEntry } = require(path.join(installed, 'lib/kit-reader'));
  for (const { id } of skills.filter(mayDeliver)) {
    const entry = readEntry(installed, id);
    assert.ok(entry.instructions && entry.notices.length && entry.notices.every(n => n.content.trim()), id);
  }
  const restricted = skills.filter(s => !mayDeliver(s));
  for (const skill of restricted) {
    assert.equal(fs.existsSync(path.join(installed, skill.path)), false, skill.id);
    assert.throws(() => readEntry(installed, skill.id), /Verified local skill required/);
  }
  const [blocked] = restricted;
  if (blocked) {
    assert.equal(JSON.parse(run('get', blocked.id)).delivery, 'metadata-only');
    assert.equal(spawnSync(process.execPath, [cli, 'add', blocked.id], { cwd: dir }).status, 1);
  }
  const id = 'frontend/frontend-design';
  run('add', id);
  assert.ok(fs.existsSync(path.join(dir, '.agents/skills/frontend-design/SKILL.md')));
  run('export', '--ids', id, '--target', 'cursor');
  assert.ok(fs.existsSync(path.join(dir, '.cursor/skills/frontend-design/SKILL.md')));
  console.log(run('mcp-check'));
  console.log('Verified curated reads and notices:', release.curatedDeliverable, 'Restricted directories excluded:', restricted.length);
}

if (require.main === module) {
  const [flag, destination, extra] = process.argv.slice(2);
  if (flag && (flag !== '--out' || !destination || extra)) throw Error('Usage: npm run check:package [-- --out <directory>]');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'knackhound-package-'));
  try {
    execFileSync('npm', ['pack', '--silent', '--pack-destination', dir], { cwd: repoRoot, stdio: 'inherit' });
    const file = path.join(dir, 'knackhound-' + release.version + '.tgz');
    verifyArchive(file);
    smokeTest(file, dir);
    if (destination) {
      fs.mkdirSync(destination, { recursive: true });
      const target = path.join(destination, path.basename(file));
      fs.copyFileSync(file, target, fs.constants.COPYFILE_EXCL);
      console.log('Saved', target, 'SHA-256', createHash('sha256').update(fs.readFileSync(target)).digest('hex'));
    }
    console.log('Verified npm archive and clean installation:', release.version, release.revision);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

module.exports = { verifyArchive };
