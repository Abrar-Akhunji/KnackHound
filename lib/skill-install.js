'use strict';

// Install one federated skill into a project in the skills-CLI layout (<target>/<name>/SKILL.md).
// Content comes only from the pinned upstream commit and must match its reviewed SHA-256.
// Bundled scripts are skipped unless explicitly requested, and nothing is ever executed.

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { fetchFederatedSkill, getFederatedSkill, federatedRoutable, safeSegments } = require('./federation');

const sourceFile = 'KNACKHOUND_SOURCE.json';
const namePattern = /^[a-z0-9][a-z0-9-]{0,63}$/;
const sha256 = (text) => createHash('sha256').update(text).digest('hex');

function installName(id) {
  const name = id.split('/').at(-1).toLowerCase();
  if (!namePattern.test(name)) throw new Error('The skill name is not a safe folder name: ' + name);
  return name;
}

function ownedBy(dest, id) {
  try {
    return JSON.parse(fs.readFileSync(path.join(dest, sourceFile), 'utf8')).id === id;
  } catch {
    return false;
  }
}

/**
 * @param {string} id  federated skill ID
 * @param {{ outRoot: string, force?: boolean, includeScripts?: boolean, fetchImpl?: Function }} options
 */
async function installFederated(id, { outRoot, force = false, includeScripts = false, fetchImpl } = {}) {
  const entry = getFederatedSkill(id);
  if (!entry) throw new Error('Unknown skill ID: ' + id);
  if (!federatedRoutable(entry)) {
    throw new Error(`"${id}" is ${entry.status} under the catalog license policy and cannot be installed. Read it upstream: ${entry.url}`);
  }
  const name = installName(id);
  const dest = path.join(outRoot, name);
  let existing = null;
  try {
    existing = fs.lstatSync(dest);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  if (existing?.isSymbolicLink()) throw new Error('The destination is a symlink: ' + dest);
  if (existing && !force) throw new Error(`${dest} already exists. Use --force to replace a skill KnackHound installed there.`);
  if (existing && !ownedBy(dest, id)) throw new Error(`${dest} was not installed by KnackHound for ${id}; refusing to replace it.`);

  const skill = await fetchFederatedSkill(id, { fetchImpl });
  const files = [{ name: 'SKILL.md', content: skill.instructions }];
  for (const notice of skill.notices) files.push({ name: notice.file, content: notice.content });
  const skipped = [];
  for (const asset of entry.skillAssets) {
    if (asset.kind === 'script' && !includeScripts) {
      skipped.push(asset.name);
      continue;
    }
    const { content } = await fetchFederatedSkill(id, { file: asset.name, fetchImpl });
    files.push({ name: asset.name, content });
  }
  const seen = new Set();
  for (const file of files) {
    if (!safeSegments(file.name) || file.name === sourceFile || seen.has(file.name)) throw new Error('Unsafe or duplicate file name: ' + file.name);
    seen.add(file.name);
  }

  fs.mkdirSync(outRoot, { recursive: true });
  const staging = fs.mkdtempSync(path.join(outRoot, '.knackhound-stage-'));
  const directory = path.join(staging, name);
  try {
    for (const file of files) {
      const target = path.join(directory, file.name);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      // Text only, never executable, even for an explicitly included script.
      fs.writeFileSync(target, file.content, { flag: 'wx', mode: 0o644 });
    }
    const provenance = {
      id, license: entry.license, upstream: entry.upstream, checksum: entry.checksum,
      files: files.map((file) => ({ name: file.name, sha256: sha256(file.content) })),
      skippedScripts: skipped, installedOn: new Date().toISOString().slice(0, 10),
      note: 'Third-party content pinned to the upstream commit above. Review it before relying on it.',
    };
    fs.writeFileSync(path.join(directory, sourceFile), JSON.stringify(provenance, null, 2) + '\n', { flag: 'wx', mode: 0o644 });
    const backup = path.join(staging, 'previous');
    if (existing) fs.renameSync(dest, backup);
    try {
      fs.renameSync(directory, dest);
    } catch (error) {
      if (existing) fs.renameSync(backup, dest);
      throw error;
    }
    return { id, dest, files: files.map(({ name: file }) => file), skippedScripts: skipped, license: entry.license, replaced: Boolean(existing) };
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
}

module.exports = { installFederated, installName, sourceFile };
