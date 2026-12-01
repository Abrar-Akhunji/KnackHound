const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..');

// The website's server build moves lib files away from the catalog, as a bundler does.
// The federated atlas must still load instead of silently falling back to an empty catalog.
test('federation finds the snapshot when its file is moved away from the catalog', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'knackhound-bundle-'));
  fs.mkdirSync(path.join(dir, 'lib'));
  for (const name of ['federation.js', 'catalog-policy.js']) fs.copyFileSync(path.join(root, 'lib', name), path.join(dir, 'lib', name));
  fs.symlinkSync(path.join(root, 'registry'), path.join(dir, 'registry')); // JSON requires are inlined by a bundler
  const script = `const { listFederated } = require(${JSON.stringify(path.join(dir, 'lib', 'federation.js'))}); console.log(listFederated().length);`;
  const result = spawnSync(process.execPath, ['-e', script], { cwd: path.join(root, 'site'), encoding: 'utf8' });
  fs.rmSync(dir, { recursive: true, force: true });
  assert.equal(result.status, 0, result.stderr);
  assert.ok(Number(result.stdout.trim()) > 1000, 'expected the federated atlas, got ' + result.stdout);
});
