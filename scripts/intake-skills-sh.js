#!/usr/bin/env node
'use strict';

// Gap-driven intake of skills listed on skills.sh, for the repositories named in an intake batch.
//
//   node scripts/intake-skills-sh.js --batch catalog/intake/<batch>.json --cache-dir <dir>
//     --sitemap <saved sitemap-skills-1.xml> --sitemap <saved sitemap-skills-2.xml> [--write]
//
// Discovery reads only skills.sh sitemap documents (saved copies, or --fetch-sitemaps for the two
// published skill sitemaps). It never requests /search or /api/. Each listed skill is resolved to a
// SKILL.md in its GitHub repository at one pinned commit through a git partial clone, then passes
// the same license, static-scan, validity and quality gates as every auto-verified Atlas entry.
// Existing snapshot entries are never re-inspected; a listed skill that is already in the snapshot
// only gains a skills.sh discovery link. Without --write it prints the outcome and changes nothing.

const fs = require('fs');
const path = require('path');
const { createGitSource } = require('../lib/git-source');
const { groupByRepo, pointersFromSitemaps, resolvePointer, skillSitemaps } = require('../lib/skills-sh-sitemap');
const { eligiblePath, inspectAutoEntry, isSkillFile, mergeIntake, parseFrontmatter } = require('../lib/federation-refresh');
const { readSnapshot, requestBytes, decode, snapshotPath } = require('../lib/federation');
const { extractDomain } = require('../lib/atlas-taxonomy');

const provider = 'skills.sh';

function parseArgs(argv) {
  const options = { sitemaps: [], write: false, fetchSitemaps: false, concurrency: 16, perRepo: 400 };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const value = () => {
      if (i + 1 >= argv.length) throw new Error(arg + ' needs a value.');
      return argv[++i];
    };
    if (arg === '--batch') options.batch = value();
    else if (arg === '--cache-dir') options.cacheDir = value();
    else if (arg === '--sitemap') options.sitemaps.push(value());
    else if (arg === '--fetch-sitemaps') options.fetchSitemaps = true;
    else if (arg === '--report') options.report = value();
    else if (arg === '--per-repo') options.perRepo = Number(value());
    else if (arg === '--write') options.write = true;
    else throw new Error('Unknown argument ' + arg);
  }
  if (!options.batch || !options.cacheDir || (!options.sitemaps.length && !options.fetchSitemaps)) {
    throw new Error('Usage: node scripts/intake-skills-sh.js --batch <file> --cache-dir <dir> (--sitemap <file>... | --fetch-sitemaps) [--report <file>] [--write]');
  }
  return options;
}

async function loadSitemaps(options) {
  if (!options.fetchSitemaps) return options.sitemaps.map((file) => fs.readFileSync(file, 'utf8'));
  const documents = [];
  for (const url of skillSitemaps) {
    const text = decode(await requestBytes(url, { headers: { 'User-Agent': 'KnackHound-Federation' }, limit: 8 * 1024 * 1024 }));
    if (!/<urlset\b/.test(text)) throw new Error('skills.sh did not return a sitemap for ' + url + ' (a bot checkpoint is not bypassed).');
    documents.push(text);
  }
  return documents;
}

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let cursor = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await fn(items[index], index);
    }
  }));
  return results;
}

// extractTags falls back to engineering-ops when no domain rule matches the header or the start of
// the body. For an intake entry with no match at all, use the plurality domain among the same
// repository's header-matched skills instead, when that domain holds at least 40% of them (and 3+).
async function repositoryDomainFallback(entries, read) {
  const header = (e) => [e.name.replace(/-/g, ' '), e.title, e.description].filter(Boolean).join(' ');
  const counts = new Map();
  const pending = [];
  for (const entry of entries) {
    const domain = extractDomain(header(entry), '', null);
    if (domain) counts.set(domain, (counts.get(domain) || 0) + 1);
    else if (entry.domain === 'engineering-ops') pending.push(entry);
  }
  const total = [...counts.values()].reduce((sum, n) => sum + n, 0);
  const [top, topCount] = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] || [];
  if (!top || top === 'engineering-ops' || topCount < 3 || topCount / total < 0.4) return { domain: null, moved: 0 };
  let moved = 0;
  await mapLimit(pending, 16, async (entry) => {
    let body = '';
    try {
      body = decode(await read(entry.upstream.repo, entry.upstream.commit, entry.upstream.path))
        .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '').slice(0, 450);
    } catch {
      return;
    }
    if (extractDomain(header(entry), body, null)) return;
    entry.domain = top;
    entry.domainSource = 'repository-plurality';
    moved++;
  });
  return { domain: top, moved };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const batch = JSON.parse(fs.readFileSync(options.batch, 'utf8'));
  if (!Array.isArray(batch.repos) || !batch.repos.length) throw new Error('The batch file needs a non-empty repos list.');
  const linkOnly = new Set((batch.linkOnly || []).map((repo) => repo.toLowerCase()));
  const { pointers, rejected } = pointersFromSitemaps(await loadSitemaps(options));
  const byRepo = groupByRepo(pointers);
  const snapshot = readSnapshot();
  const byUpstream = new Map(snapshot.entries.map((e) => [`${e.upstream.repo.toLowerCase()}/${e.upstream.path}`, e]));
  const git = createGitSource({ cacheDir: path.resolve(options.cacheDir) });
  const adapters = { inspect: git.inspect, inspectRepo: git.inspectRepo, read: git.read };
  const now = new Date().toISOString();
  const fileCache = new Map();
  const mirror = new Map();
  const report = [];
  const intake = [];

  for (const repo of batch.repos) {
    const listed = byRepo.get(repo.toLowerCase());
    const row = { repo, listed: listed ? listed.pointers.length : 0, resolved: 0, existing: 0, unresolved: [], ambiguous: 0, outcomes: {} };
    report.push(row);
    if (!listed) continue;
    let tree;
    try {
      tree = await git.inspectRepo(listed.repo);
    } catch (error) {
      row.error = error.message;
      for (const pointer of listed.pointers) intake.push({ discovery: pointer });
      continue;
    }
    row.commit = tree.commit;
    const skillPaths = [...tree.files.keys()].filter((file) => isSkillFile(file) && eligiblePath(file) &&
      tree.files.get(file).mode === '100644');
    const candidates = [];
    const listedPointers = listed.pointers.slice(0, options.perRepo);
    // When a listed slug is not a directory name, match it to the `name:` in a SKILL.md's frontmatter.
    const byName = new Map();
    if (listedPointers.some((pointer) => !resolvePointer(pointer, skillPaths).path)) {
      const listedSlugs = new Set(listedPointers.map(({ slug }) => slug));
      const unnamed = skillPaths.filter((file) => !listedSlugs.has(file.split('/').at(-2))).slice(0, 600);
      await mapLimit(unnamed, options.concurrency, async (file) => {
        try {
          const { names } = parseFrontmatter(decode(await git.read(listed.repo, tree.commit, file)));
          for (const [, name] of names) if (!byName.has(name)) byName.set(name, file);
        } catch {
          // An unreadable SKILL.md stays unmatched.
        }
      });
    }
    for (const pointer of listedPointers) {
      let { path: file, alternatives } = resolvePointer(pointer, skillPaths);
      if (!file && byName.has(pointer.slug)) file = byName.get(pointer.slug);
      if (alternatives > 0) row.ambiguous++;
      if (!file) {
        row.unresolved.push(pointer.slug);
        intake.push({ discovery: pointer });
        continue;
      }
      const existingKey = `${listed.repo.toLowerCase()}/${file}`;
      if (byUpstream.has(existingKey)) {
        row.existing++;
        intake.push({ discovery: { ...pointer, path: file, existingKey } });
        continue;
      }
      candidates.push({ ...pointer, repo: listed.repo, path: file, commit: tree.commit, collection: provider });
    }
    row.resolved = candidates.length;
    const inspected = await mapLimit(candidates, options.concurrency, (candidate) =>
      inspectAutoEntry(candidate, undefined, adapters, now, { [provider]: [] }, {}, mirror, fileCache));
    const fallback = await repositoryDomainFallback(inspected.filter(Boolean), git.read);
    if (fallback.moved) row.domainFallback = fallback;
    inspected.forEach((entry, index) => {
      const pointer = candidates[index];
      if (!entry) {
        row.outcomes.failed = (row.outcomes.failed || 0) + 1;
        intake.push({ discovery: pointer });
        return;
      }
      let result = { ...entry, sources: [{ source: 'github-repository', url: entry.upstream.url }, { source: provider, url: pointer.url }] };
      if (linkOnly.has(listed.repo.toLowerCase()) && result.status === 'approved') {
        const { mirror: ignoredMirror, skillAssets: ignoredAssets, ...rest } = result;
        result = { ...rest, status: 'metadata-only', trustTier: 'metadata-only', skillAssets: [],
          reason: 'Link only by maintainer decision: the reviewed subset of this repository is vendored as curated skills.' };
      }
      row.outcomes[result.status] = (row.outcomes[result.status] || 0) + 1;
      intake.push({ entry: result, discovery: pointer });
    });
  }

  const status = {
    state: 'reachable',
    tier: 'directory',
    access: 'sitemap',
    reason: 'Discovery from the published skill sitemaps only; content, license and checksums come from GitHub at pinned commits. No /search or /api/ requests.',
    sitemaps: skillSitemaps,
    ...(batch.sitemapRetrievedAt ? { sitemapRetrievedAt: batch.sitemapRetrievedAt } : {}),
    queryBudget: skillSitemaps.length,
    attempted: skillSitemaps.length,
    succeeded: skillSitemaps.length,
    sampled: pointers.length,
    matched: report.reduce((sum, row) => sum + row.listed, 0),
    rejectedUrls: rejected,
  };
  const { snapshot: next, added, linked, unresolved } = mergeIntake(snapshot, intake, { provider, status });
  const summary = { listedOnSkillsSh: pointers.length, batchRepos: batch.repos.length, added, linked, unresolved,
    entriesBefore: snapshot.entries.length, entriesAfter: next.entries.length, routable: next.funnel.totals.routable };
  if (options.report) fs.writeFileSync(options.report, JSON.stringify({ summary, repos: report }, null, 2) + '\n');
  if (options.write) {
    const temp = snapshotPath + '.tmp';
    fs.writeFileSync(temp, JSON.stringify(next, null, 2) + '\n');
    fs.renameSync(temp, snapshotPath);
  }
  process.stderr.write(JSON.stringify(summary, null, 2) + '\n');
}

main().catch((error) => {
  console.error('skills.sh intake failed: ' + error.message);
  process.exitCode = 1;
});
