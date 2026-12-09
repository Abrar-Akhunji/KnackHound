'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createGitSource, parseLsTree } = require('../lib/git-source');
const { pointerFromUrl, pointersFromSitemaps, resolvePointer, sitemapLocations } = require('../lib/skills-sh-sitemap');
const { mergeIntake } = require('../lib/federation-refresh');
const { readSnapshot } = require('../lib/federation');

const commit = 'a'.repeat(40);

test('git ls-tree records parse into blobs with modes; submodules and trees are skipped', () => {
  const raw = Buffer.from([
    `100644 blob ${'1'.repeat(40)}\tskills/alpha/SKILL.md`,
    `100755 blob ${'2'.repeat(40)}\tskills/alpha/run.sh`,
    `160000 commit ${'3'.repeat(40)}\tvendor/sub`,
    `100644 blob ${'4'.repeat(40)}\tdocs/a file with spaces.md`,
  ].join('\0') + '\0');
  const files = parseLsTree(raw);
  assert.deepEqual([...files.keys()], ['skills/alpha/SKILL.md', 'skills/alpha/run.sh', 'docs/a file with spaces.md']);
  assert.equal(files.get('skills/alpha/run.sh').mode, '100755');
  assert.throws(() => parseLsTree(Buffer.from('garbage\0')), /Unexpected git tree record/);
});

test('the git source fetches one commit as a blobless partial clone and reports no metadata license', async (t) => {
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kh-git-'));
  t.after(() => fs.rmSync(cacheDir, { recursive: true, force: true }));
  const calls = [];
  const git = async (args) => {
    calls.push(args);
    if (args[0] === 'init') fs.writeFileSync(path.join(args.at(-1), 'HEAD'), 'ref: refs/heads/main\n');
    if (args[2] === 'rev-parse') return Buffer.from(commit + '\n');
    if (args[2] === 'ls-tree') return Buffer.from(`100644 blob ${'1'.repeat(40)}\tSKILL.md\0`);
    return Buffer.alloc(0);
  };
  const source = createGitSource({ cacheDir, git });
  const tree = await source.inspectRepo('Owner/Repo');
  assert.equal(tree.commit, commit);
  assert.ok(tree.files.has('SKILL.md'));
  assert.equal(tree.metadata.license, null);
  assert.equal(tree.metadata.access, 'git');
  const fetch = calls.find((args) => args.includes('fetch'));
  assert.ok(fetch.includes('--filter=blob:none') && fetch.includes('--depth=1') && fetch.includes('--no-tags'));
  assert.ok(fetch.includes('https://github.com/Owner/Repo.git') && fetch.at(-1) === 'HEAD');
  await source.inspect('owner/repo');
  assert.equal(calls.filter((args) => args.includes('fetch')).length, 1, 'a repository is fetched once per run');
  await assert.rejects(source.inspect('../etc'), /Invalid repository name/);
  await assert.rejects(source.inspect('a/b/c'), /Invalid repository name/);
});

test('a pinned commit is fetched by id and must match', async (t) => {
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kh-git-'));
  t.after(() => fs.rmSync(cacheDir, { recursive: true, force: true }));
  const other = 'b'.repeat(40);
  const git = async (args) => {
    if (args[0] === 'init') fs.writeFileSync(path.join(args.at(-1), 'HEAD'), 'x');
    if (args[2] === 'fetch') assert.equal(args.at(-1), other);
    if (args[2] === 'rev-parse') return Buffer.from(commit);
    return Buffer.alloc(0);
  };
  await assert.rejects(createGitSource({ cacheDir, git, pins: { 'o/r': other } }).inspect('o/r'), /Invalid git head/);
});

test('only https skills.sh URLs of the form owner/repo/skill become pointers', () => {
  assert.deepEqual(pointerFromUrl('https://www.skills.sh/vercel-labs/skills/find-skills'),
    { repo: 'vercel-labs/skills', slug: 'find-skills', url: 'https://skills.sh/vercel-labs/skills/find-skills' });
  for (const url of [
    'https://www.skills.sh/vercel-labs',
    'https://www.skills.sh/vercel-labs/skills',
    'http://www.skills.sh/a/b/c',
    'https://evil.example/a/b/c',
    'https://www.skills.sh/a/b/c?x=1',
    'https://www.skills.sh/a/b/Upper_Case',
    'https://www.skills.sh/a/../c',
    'https://www.skills.sh/search/q/x/y',
    'not a url',
  ]) assert.equal(pointerFromUrl(url), null, url);
});

test('sitemaps parse into ranked, de-duplicated pointers; a checkpoint page is not a sitemap', () => {
  const xml = (urls) => `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${
    urls.map((u) => `<url><loc>${u}</loc></url>`).join('')}</urlset>`;
  const { pointers, rejected } = pointersFromSitemaps([
    xml(['https://www.skills.sh/a/b/one', 'https://www.skills.sh/a/b/two', 'https://www.skills.sh/a']),
    xml(['https://www.skills.sh/A/B/one', 'https://www.skills.sh/c/d/three']),
  ]);
  assert.deepEqual(pointers.map(({ repo, slug, listingRank }) => [repo, slug, listingRank]),
    [['a/b', 'one', 1], ['a/b', 'two', 2], ['c/d', 'three', 3]]);
  assert.equal(rejected, 1);
  assert.throws(() => sitemapLocations('<!DOCTYPE html><title>Vercel Security Checkpoint</title>'), /Not a sitemap/);
});

test('a listed skill resolves to its shallowest matching directory', () => {
  const paths = ['docs/ja/skills/x/SKILL.md', 'skills/x/SKILL.md', '.agents/skills/x/SKILL.md', 'skills/y/SKILL.md'];
  assert.deepEqual(resolvePointer({ slug: 'x' }, paths), { path: 'skills/x/SKILL.md', alternatives: 2 });
  assert.deepEqual(resolvePointer({ slug: 'z' }, paths), { path: null, alternatives: 0 });
});

test('merging an empty intake leaves the snapshot byte-identical', () => {
  const snapshot = readSnapshot();
  const { snapshot: next, added, linked } = mergeIntake(snapshot, [], { provider: 'skills.sh', status: snapshot.sources['skills.sh'] });
  assert.equal(added, 0);
  assert.equal(linked, 0);
  assert.ok(JSON.stringify(next) === JSON.stringify(snapshot), 'snapshot changed');
});

test('merging adds new entries once, links existing ones and records unresolved pointers', () => {
  const snapshot = readSnapshot();
  const existing = snapshot.entries.find((entry) => entry.status === 'approved' && !entry.duplicateOf);
  const fresh = { ...existing, id: 'federated/example/new/fresh-skill', name: 'fresh-skill', checksum: 'f'.repeat(64), fingerprint: null,
    upstream: { ...existing.upstream, repo: 'example/new', path: 'skills/fresh-skill/SKILL.md' }, sources: [{ source: 'skills.sh', url: 'https://skills.sh/example/new/fresh-skill' }] };
  const intake = [
    { entry: fresh, discovery: { repo: 'example/new', slug: 'fresh-skill', url: 'https://skills.sh/example/new/fresh-skill' } },
    { entry: fresh, discovery: { repo: 'example/new', slug: 'fresh-skill', url: 'https://skills.sh/example/new/fresh-skill' } },
    { discovery: { repo: existing.upstream.repo, slug: existing.name, url: 'https://skills.sh/x/y/z',
      existingKey: `${existing.upstream.repo.toLowerCase()}/${existing.upstream.path}` } },
    { discovery: { repo: 'example/new', slug: 'missing', url: 'https://skills.sh/example/new/missing' } },
  ];
  const { snapshot: next, added, linked, unresolved } = mergeIntake(snapshot, intake, { provider: 'skills.sh', status: { tier: 'directory', sampled: 4 } });
  assert.equal(added, 1);
  assert.equal(next.entries.length, snapshot.entries.length + 1);
  assert.equal(unresolved, 1);
  const updated = next.entries.find((entry) => entry.id === existing.id);
  assert.equal(linked, existing.sources.some(({ source }) => source === 'skills.sh') ? 0 : 1);
  assert.ok(updated.sources.some(({ source }) => source === 'skills.sh'));
  assert.ok(next.candidates['skills.sh'].some(({ slug }) => slug === 'missing'));
  assert.equal(next.funnel.totals.discovered, snapshot.funnel.totals.discovered + 2);
  assert.equal(existing.sources.some(({ url }) => url === 'https://skills.sh/x/y/z'), false, 'the input snapshot is not mutated');
});

test('a scheduled refresh re-verifies sitemap-intake entries instead of dropping them', async () => {
  const { digest } = require('../lib/federation');
  const { inspectAutoEntry, refreshCatalog } = require('../lib/federation-refresh');
  const skill = Buffer.from('---\nname: listed-skill\ndescription: Use when planning a project scope with clear constraints.\n---\n' +
    '# Listed skill\n\n## When to use\nUse when scoping a project.\n\n## Steps\n1. Collect the constraints and list the outcomes.\n' +
    '2. Draft two options and choose the smallest that covers every outcome.\n\n## Verify\nCheck each outcome against the draft.\n\n' +
    '## Example\nA brief for a landing page becomes three scoped tasks with acceptance checks.\n');
  const license = fs.readFileSync(path.join(__dirname, '..', 'LICENSE'));
  const files = { 'skills/listed-skill/SKILL.md': skill, 'skills/listed-skill/LICENSE': license };
  const tree = { commit: digest(skill).slice(0, 40), files: new Map(Object.keys(files).map((p) => [p, { mode: '100644' }])) };
  const adapters = {
    inspectRepo: async (repo) => ({ metadata: { full_name: repo, private: false, fork: null, archived: null, license: null }, ...tree }),
    inspect: async () => tree,
    read: async (_repo, _commit, file) => files[file],
  };
  const page = 'https://skills.sh/owner/listed/listed-skill';
  const entry = await inspectAutoEntry({ repo: 'owner/listed', path: 'skills/listed-skill/SKILL.md', slug: 'listed-skill', collection: 'skills.sh' },
    undefined, adapters, '2026-12-09T00:00:00.000Z', { 'skills.sh': [] }, {}, new Map(), new Map());
  assert.equal(entry.status, 'approved', entry.reason);
  const status = { state: 'reachable', tier: 'directory', access: 'sitemap', sampled: 1 };
  const { snapshot } = mergeIntake({ schemaVersion: 1, sources: {}, entries: [] },
    [{ entry: { ...entry, sources: [{ source: 'github-repository', url: entry.upstream.url }, { source: 'skills.sh', url: page }] },
      discovery: { repo: 'owner/listed', slug: 'listed-skill', url: page } }], { provider: 'skills.sh', status });
  const next = await refreshCatalog({
    reviewed: [], previous: snapshot, mirror: new Map(), autoVerify: true,
    adapters: { ...adapters, discover: async () => ({ discoveries: {}, sources: { 'skills.sh': { state: 'skipped', tier: 'directory', access: 'oidc' } } }) },
  });
  const kept = next.entries.find(({ id }) => id === 'federated/owner/listed/listed-skill');
  assert.equal(kept?.status, 'approved');
  assert.deepEqual(kept.sources.map(({ source }) => source), ['github-repository', 'skills.sh']);
  assert.equal(kept.sources[1].url, page);
  assert.equal(next.sources['skills.sh'].access, 'sitemap');
  assert.equal(next.sources['skills.sh'].retainedPointers, 1);
});
