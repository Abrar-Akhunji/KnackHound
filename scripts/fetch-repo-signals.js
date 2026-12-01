#!/usr/bin/env node
// Fetch public repository signals (stars, last push, archived) for every federated source repo
// through the official GitHub REST API, and write catalog/federated/repo-signals.json.
//
//   GITHUB_TOKEN=... node scripts/fetch-repo-signals.js [--limit N]
//
// Without a token, GitHub allows 60 requests an hour, so the script stops at the quota and keeps
// the signals it already has. The token is held in memory only and never logged.

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { readSnapshot } = require('../lib/federation');

const root = path.join(__dirname, '..');
const target = path.join(root, 'catalog', 'federated', 'repo-signals.json');
const repoPattern = /^[\w.-]+\/[\w.-]+$/;
const args = process.argv.slice(2);
const limit = args.includes('--limit') ? Number(args[args.indexOf('--limit') + 1]) : Infinity;

function previous() {
  try {
    return JSON.parse(fs.readFileSync(target, 'utf8')).repos || {};
  } catch {
    return {};
  }
}

async function fetchRepo(repo, token) {
  const response = await fetch('https://api.github.com/repos/' + repo, {
    redirect: 'follow',
    signal: AbortSignal.timeout(15000),
    headers: { accept: 'application/vnd.github+json', 'user-agent': 'knackhound-catalog',
      ...(token ? { authorization: 'Bearer ' + token } : {}) },
  });
  if (response.status === 401) return { stop: 'GitHub rejected the credentials (HTTP 401).' };
  if (response.status === 403 || response.status === 429) return { stop: 'GitHub API quota reached.' };
  if (response.status === 404 || response.status === 451) return { gone: true };
  if (!response.ok) throw new Error('GitHub returned HTTP ' + response.status + ' for ' + repo);
  const data = await response.json();
  return {
    signal: {
      stars: Number.isInteger(data.stargazers_count) ? data.stargazers_count : null,
      pushedAt: typeof data.pushed_at === 'string' ? data.pushed_at.slice(0, 10) : null,
      archived: data.archived === true,
    },
  };
}

async function main() {
  const token = process.env.GITHUB_TOKEN || undefined;
  const repos = [...new Set(readSnapshot().entries.map(({ upstream }) => upstream?.repo).filter((repo) => repoPattern.test(repo || '')))].sort();
  const signals = previous();
  let fetched = 0;
  let gone = 0;
  let stopped = null;
  for (const repo of repos.slice(0, limit)) {
    const result = await fetchRepo(repo, token);
    if (result.stop) {
      stopped = result.stop;
      break;
    }
    if (result.gone) {
      signals[repo] = { stars: null, pushedAt: null, archived: true, unavailable: true };
      gone += 1;
    } else signals[repo] = result.signal;
    fetched += 1;
  }
  if (!fetched && !Object.keys(signals).length) {
    console.log(JSON.stringify({ repos: repos.length, fetched, stopped }));
    return;
  }
  const sorted = Object.fromEntries(Object.entries(signals).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(target, JSON.stringify({ schemaVersion: 1, fetchedAt: new Date().toISOString().slice(0, 10), repos: sorted }, null, 1) + '\n');
  console.log(JSON.stringify({ repos: repos.length, fetched, unavailable: gone, stopped, stored: Object.keys(sorted).length }));
}

main().catch((error) => {
  console.error('Repository signal fetch failed: ' + error.message);
  process.exitCode = 1;
});
