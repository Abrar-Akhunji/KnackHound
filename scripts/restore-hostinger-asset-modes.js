'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { skills } = require('../registry/skills.json');

const root = fs.realpathSync(path.join(__dirname, '..'));
let restored = 0;

for (const skill of skills) {
  const directory = path.join(root, skill.path);
  const source = JSON.parse(fs.readFileSync(path.join(directory, 'SOURCE.json'), 'utf8'));
  const integrity = source.contentIntegrity;
  if (!integrity) continue;
  const executable = new Set(integrity.executablePaths);
  const assets = new Map(Object.entries(integrity.files));
  for (const notice of source.licenseFiles || []) assets.set(notice.localPath, notice.sha256);
  for (const [relative, expected] of assets) {
    if (relative.includes('\\') || relative.split('/').some((part) => !part || part === '.' || part === '..')) {
      throw new Error('Invalid curated file path: ' + skill.id);
    }
    const target = path.join(directory, relative);
    const info = fs.lstatSync(target, { throwIfNoEntry: false });
    // A staging or slim package may ship a subset of optional supporting assets.
    if (!info) continue;
    if (!info.isFile() || fs.realpathSync(target) !== target) {
      throw new Error('Expected a regular curated file: ' + skill.id + '/' + relative);
    }
    const mode = executable.has(relative) ? 0o755 : 0o644;
    if ((info.mode & 0o777) === mode) continue;
    const digest = createHash('sha256').update(fs.readFileSync(target)).digest('hex');
    if (digest !== expected) {
      throw new Error('Curated file checksum changed: ' + skill.id + '/' + relative);
    }
    fs.chmodSync(target, mode);
    restored += 1;
  }
}

console.log('Restored recorded modes on ' + restored + ' curated files.');
