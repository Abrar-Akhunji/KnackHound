'use strict';

// skills.sh discovery from its published sitemaps only. robots.txt (read 2026-12-09) allows `/`
// and lists https://www.skills.sh/sitemap.xml; it disallows /search, /api/, /internal/ and
// /debug-security/, which KnackHound never requests. A sitemap URL names a skill as
// https://www.skills.sh/<owner>/<repo>/<skill>. skills.sh is only the discovery source: content,
// license and checksums always come from the GitHub repository at a pinned commit.

const sitemapIndex = 'https://www.skills.sh/sitemap.xml';
const skillSitemaps = ['https://www.skills.sh/sitemap-skills-1.xml', 'https://www.skills.sh/sitemap-skills-2.xml'];
const repoPattern = /^[\w.-]+\/[\w.-]+$/;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const hosts = new Set(['skills.sh', 'www.skills.sh']);

function sitemapLocations(xml) {
  if (typeof xml !== 'string' || !/<(?:urlset|sitemapindex)\b/.test(xml)) throw new Error('Not a sitemap document.');
  return Array.from(xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g), (m) => m[1]
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'"));
}

function pointerFromUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || !hosts.has(url.hostname) || url.search || url.hash) return null;
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length !== 3) return null;
  const [owner, name, slug] = parts.map(decodeURIComponent);
  const repo = owner + '/' + name;
  if (!repoPattern.test(repo) || repo.includes('..') || !slugPattern.test(slug)) return null;
  return { repo, slug, url: 'https://skills.sh/' + repo + '/' + slug };
}

// Sitemap order is kept as `listingRank` (1 = first listed); it is a discovery order, not a rating.
function pointersFromSitemaps(xmlDocuments) {
  const seen = new Set();
  const pointers = [];
  let rejected = 0;
  for (const xml of xmlDocuments) {
    for (const loc of sitemapLocations(xml)) {
      const pointer = pointerFromUrl(loc);
      if (!pointer) {
        rejected++;
        continue;
      }
      const key = pointer.repo.toLowerCase() + '/' + pointer.slug;
      if (seen.has(key)) continue;
      seen.add(key);
      pointers.push({ ...pointer, listingRank: pointers.length + 1 });
    }
  }
  return { pointers, rejected };
}

function groupByRepo(pointers) {
  const repos = new Map();
  for (const pointer of pointers) {
    const key = pointer.repo.toLowerCase();
    if (!repos.has(key)) repos.set(key, { repo: pointer.repo, pointers: [] });
    repos.get(key).pointers.push(pointer);
  }
  return repos;
}

// A listed skill resolves to the SKILL.md whose directory name is the skill's slug. When several
// directories share the slug, the shallowest path wins, then the alphabetically first.
function resolvePointer(pointer, skillPaths) {
  const matches = skillPaths.filter((file) => file.split('/').at(-2) === pointer.slug);
  matches.sort((a, b) => a.split('/').length - b.split('/').length || a.localeCompare(b));
  return { path: matches[0] || null, alternatives: Math.max(0, matches.length - 1) };
}

module.exports = { groupByRepo, pointerFromUrl, pointersFromSitemaps, resolvePointer, sitemapIndex, sitemapLocations, skillSitemaps };
