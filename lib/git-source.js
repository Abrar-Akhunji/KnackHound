'use strict';

// Reads public GitHub repositories over the git protocol instead of the GitHub REST API.
// A partial clone (`--filter=blob:none`) of one commit gives the same tree a REST tree walk
// gives, with file modes; file bytes are then read at that pinned commit. No checkout is made,
// so no upstream file is ever written to the working tree or executed.

const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');
const { retrieve } = require('./federation');

const repoPattern = /^[\w.-]+\/[\w.-]+$/;
const commitPattern = /^[0-9a-f]{40}$/;
const maxTreeEntries = 250000;

function gitEnv() {
  return {
    PATH: process.env.PATH,
    HOME: process.env.HOME,
    ...(process.env.HTTPS_PROXY ? { HTTPS_PROXY: process.env.HTTPS_PROXY } : {}),
    ...(process.env.https_proxy ? { https_proxy: process.env.https_proxy } : {}),
    ...(process.env.GIT_SSL_CAINFO ? { GIT_SSL_CAINFO: process.env.GIT_SSL_CAINFO } : {}),
    GIT_TERMINAL_PROMPT: '0',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_ASKPASS: 'true',
  };
}

function runGit(args, { cwd, timeout = 180000, maxBuffer = 128 * 1024 * 1024 } = {}) {
  return new Promise((resolve, reject) => {
    execFile('git', ['-c', 'protocol.file.allow=never', '-c', 'core.hooksPath=/dev/null', ...args],
      { cwd, timeout, maxBuffer, encoding: 'buffer', env: gitEnv() }, (error, stdout, stderr) => {
        if (!error) return resolve(stdout);
        const message = String(stderr || error.message).trim().split('\n').slice(-1)[0];
        const failure = new Error('git ' + args[0] + ' failed: ' + message);
        if (/not found|does not exist|could not read Username|Authentication failed/i.test(message)) failure.status = 404;
        reject(failure);
      });
  });
}

// `git ls-tree -r -z` lines: "<mode> SP <type> SP <object> TAB <path>\0".
function parseLsTree(buffer) {
  const files = new Map();
  for (const record of buffer.toString('utf8').split('\0')) {
    if (!record) continue;
    const tab = record.indexOf('\t');
    if (tab < 0) throw new Error('Unexpected git tree record.');
    const [mode, type, sha] = record.slice(0, tab).split(' ');
    const file = record.slice(tab + 1);
    if (type !== 'blob') continue;
    files.set(file, { path: file, mode, type, sha });
    if (files.size > maxTreeEntries) throw new Error('Repository tree is too large to inventory.');
  }
  return files;
}

function createGitSource({ cacheDir, git = runGit, fetchImpl, pins = {} } = {}) {
  if (!cacheDir) throw new Error('createGitSource needs a cacheDir outside the repository.');
  const trees = new Map();

  async function inspect(repo) {
    if (!repoPattern.test(repo) || repo.includes('..')) throw new Error('Invalid repository name.');
    const key = repo.toLowerCase();
    if (!trees.has(key)) {
      trees.set(key, (async () => {
        const dir = path.join(cacheDir, key.replace('/', '__') + '.git');
        if (!fs.existsSync(path.join(dir, 'HEAD'))) {
          fs.mkdirSync(dir, { recursive: true });
          await git(['init', '-q', '--bare', dir]);
        }
        const pin = pins[key];
        if (pin && !commitPattern.test(pin)) throw new Error('Invalid pinned commit.');
        await git(['-C', dir, 'fetch', '-q', '--filter=blob:none', '--depth=1', '--no-tags',
          'https://github.com/' + repo + '.git', pin || 'HEAD']);
        const commit = (await git(['-C', dir, 'rev-parse', 'FETCH_HEAD^{commit}'])).toString('utf8').trim();
        if (!commitPattern.test(commit) || (pin && commit !== pin)) throw new Error('Invalid git head.');
        const files = parseLsTree(await git(['-C', dir, 'ls-tree', '-r', '-z', '--full-tree', commit]));
        return { commit, files, dir };
      })());
    }
    const { commit, files } = await trees.get(key);
    return { commit, files };
  }

  // The git protocol exposes no repository metadata. A successful anonymous fetch proves the
  // repository is public; fork and archive state stay unknown, and license comes only from
  // files in the tree (verifySkillDirectoryLicense), never from a metadata hint.
  async function inspectRepo(repo) {
    const tree = await inspect(repo);
    return { metadata: { full_name: repo, private: false, fork: null, archived: null, license: null, access: 'git' }, ...tree };
  }

  async function read(repo, commit, file) {
    try {
      return await retrieve(repo, commit, file, fetchImpl);
    } catch (error) {
      const tree = trees.get(repo.toLowerCase());
      if (!tree) throw error;
      const { dir, commit: fetched } = await tree;
      if (fetched !== commit) throw error;
      return git(['-C', dir, 'cat-file', 'blob', commit + ':' + file], { maxBuffer: 2 * 1024 * 1024 });
    }
  }

  return { inspect, inspectRepo, read };
}

module.exports = { createGitSource, parseLsTree, runGit };
