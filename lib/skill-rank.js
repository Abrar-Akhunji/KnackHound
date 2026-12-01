'use strict';

// Composite quality rank in [0, 1] for catalog skills. Each component is in [0, 1], and a missing
// signal counts as a neutral 0.5 rather than as evidence either way. The rank is a tie-breaking
// prior for retrieval; it never makes an undeliverable skill deliverable.

const fs = require('node:fs');
const path = require('node:path');

const weights = { license: 0.25, structure: 0.25, trust: 0.15, recency: 0.15, popularity: 0.12, usage: 0.08 };
const catalogDirs = [path.join(__dirname, '..', 'catalog'), path.join(process.cwd(), 'catalog'), path.join(process.cwd(), '..', 'catalog')];

function readOptional(relative) {
  for (const dir of catalogDirs) {
    try {
      return JSON.parse(fs.readFileSync(path.join(dir, relative), 'utf8'));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  return null;
}

let signals;
function loadSignals() {
  if (signals) return signals;
  signals = {
    repos: readOptional(path.join('federated', 'repo-signals.json'))?.repos || {},
    usage: readOptional('usage-signals.json')?.skills || {},
  };
  return signals;
}

const neutral = 0.5;
function recency(pushedAt, now) {
  if (!pushedAt) return neutral;
  const days = (now - Date.parse(pushedAt)) / 86400000;
  if (!Number.isFinite(days)) return neutral;
  return days <= 90 ? 1 : days >= 900 ? 0.1 : 1 - 0.9 * (days - 90) / 810;
}
const popularity = (stars) => (Number.isInteger(stars) ? Math.min(1, Math.log10(stars + 1) / 4) : neutral);

// Laplace-smoothed share of useful outcomes, shrunk towards neutral until there are reports.
function usage(entry) {
  if (!entry) return neutral;
  const rated = (entry.useful || 0) + (entry.mixed || 0) + (entry.unhelpful || 0);
  const score = ((entry.useful || 0) + 0.5 * (entry.mixed || 0) + 1) / (rated + 2);
  const confidence = Math.min(1, rated / 20);
  return neutral + (score - neutral) * confidence;
}

/**
 * @param {object} skill  a registry skill or a federated snapshot entry
 * @param {{ now?: number, repos?: object, usageSignals?: object }} [options]
 * @returns {{ rank: number, components: Record<string, number> }}
 */
function rankSkill(skill, options = {}) {
  const { repos, usage: usageSignals } = { ...loadSignals(), ...(options.repos ? { repos: options.repos } : {}),
    ...(options.usageSignals ? { usage: options.usageSignals } : {}) };
  const now = options.now ?? Date.now();
  const federated = String(skill.id).startsWith('federated/');
  const components = {};
  if (federated) {
    components.license = skill.reviewTier === 'reviewed' ? 1 : skill.status === 'approved' ? 0.7 : 0;
    const checks = Object.values(skill.validity?.checks || {});
    const valid = checks.length ? checks.filter(Boolean).length / checks.length : neutral;
    const quality = skill.quality?.maxPoints ? skill.quality.points / skill.quality.maxPoints : neutral;
    components.structure = (valid + quality) / 2;
    components.trust = Number.isFinite(skill.trustScore) ? Math.max(0, Math.min(1, skill.trustScore / 80)) : neutral;
    const repo = repos[skill.upstream?.repo];
    components.recency = repo?.archived ? 0 : recency(repo?.pushedAt, now);
    components.popularity = popularity(repo?.stars);
  } else {
    // Curated skills were reviewed when vendored and are pinned by content hash.
    components.license = ['unverified', 'unknown', 'unlicensed'].includes(skill.license) ? 0 : 1;
    components.structure = skill.frontmatter ? 1 : 0.5;
    components.trust = 1;
    components.recency = neutral;
    components.popularity = neutral;
  }
  components.usage = usage(usageSignals[skill.id]);
  const rank = Object.entries(weights).reduce((sum, [name, weight]) => sum + weight * components[name], 0);
  return { rank: Math.round(rank * 1000) / 1000, components };
}

module.exports = { rankSkill, weights };
