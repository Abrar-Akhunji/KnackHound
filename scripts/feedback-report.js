#!/usr/bin/env node
// Aggregate feedback (JSON lines from KNACKHOUND_OUTCOME_FILE, a collector, or the website's
// Blob store via `npm --prefix site run feedback:export`).
//
//   node scripts/feedback-report.js feedback.jsonl
//     writes catalog/usage-signals.json      per-skill counts used as a bounded ranking signal
//     writes bench/scorecard/inbox.json      shared briefs that went badly, for a person to label
//     writes bench/scorecard/gap-report.json misses by domain and action, picked ranks, skills
//                                            never picked, and the suggestions queue
//     writes catalog/gap-queries.json        the most-missed domains as refresh search phrases
//     prints the gap report as Markdown
//
// Records are re-validated here: anything malformed or naming an unknown skill is dropped,
// because collectors receive input from the public internet.

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { buildRecord, buildSuggestion, scrub } = require('../lib/feedback');
const { taskDomains } = require('../lib/intent-contract');
const { skills } = require('../registry/skills.json');
const { getFederatedSkill } = require('../lib/federation');

const root = path.join(__dirname, '..');
const argv = process.argv.slice(2);
const outAt = argv.indexOf('--out');
// --out writes the four files under another directory (same relative paths), for dry runs and tests.
const outRoot = outAt >= 0 ? path.resolve(argv[outAt + 1] || '') : root;
const input = argv.filter((value, index) => outAt < 0 || (index !== outAt && index !== outAt + 1))[0];
if (!input || (outAt >= 0 && !argv[outAt + 1])) {
  console.error('Usage: node scripts/feedback-report.js <feedback.jsonl> [--out <directory>]');
  process.exit(2);
}
const outFile = (...parts) => {
  const file = path.join(outRoot, ...parts);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  return file;
};
const localIds = new Set(skills.map(({ id }) => id));
const { getMotion } = require('../lib/motion-catalog');
const { getResource } = require('../lib/kit-delivery');
const known = (id) => localIds.has(id) || Boolean(getFederatedSkill(id)) || Boolean(getResource(id)) || Boolean(getMotion(id));

const usage = new Map();
const inbox = [];
const ranks = {};
const bySource = {};
const gaps = new Map();
const suggestions = [];
let accepted = 0;
let dropped = 0;
const day = /^\d{4}-\d{2}-\d{2}$/;
const gapField = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
for (const line of fs.readFileSync(input, 'utf8').split('\n')) {
  if (!line.trim()) continue;
  let raw;
  try {
    raw = JSON.parse(line);
  } catch {
    dropped += 1;
    continue;
  }
  if (raw && raw.type === 'gap') {
    // Only fixed values: a domain from the contract, a slug action, a known status and a day.
    const domain = taskDomains.includes(raw.domain) ? raw.domain : 'unknown';
    if (!['no_match', 'partial'].includes(raw.status) || !day.test(raw.date) || !gapField.test(String(raw.action))) {
      dropped += 1;
      continue;
    }
    const key = [raw.status, domain, raw.action].join('\t');
    const n = Number.isInteger(raw.count) && raw.count > 0 && raw.count <= 1e6 ? raw.count : 1;
    gaps.set(key, (gaps.get(key) || 0) + n);
    continue;
  }
  if (raw && raw.type === 'suggestion') {
    try {
      suggestions.push({ ...buildSuggestion(raw), date: day.test(raw.date) ? raw.date : null });
    } catch {
      dropped += 1;
    }
    continue;
  }
  let record;
  try {
    // Re-run the same validation the server applies, then keep the original day.
    record = { ...buildRecord({ ...raw, consent: true, shareBrief: Boolean(raw.brief) }, known,
      ['agent', 'site'].includes(raw.source) ? raw.source : undefined), date: raw.date };
    if (raw.brief) record.brief = scrub(raw.brief);
  } catch {
    dropped += 1;
    continue;
  }
  accepted += 1;
  bySource[record.source || 'unknown'] = (bySource[record.source || 'unknown'] || 0) + 1;
  if (record.rank !== undefined) ranks[record.rank ?? 'not offered'] = (ranks[record.rank ?? 'not offered'] || 0) + 1;
  const bump = (id, field) => {
    if (!usage.has(id)) usage.set(id, { offered: 0, picked: 0, read: 0, useful: 0, mixed: 0, unhelpful: 0 });
    usage.get(id)[field] += 1;
  };
  for (const id of record.offered || []) bump(id, 'offered');
  if (record.picked) {
    bump(record.picked, 'picked');
    bump(record.picked, record.result);
    if (record.read) bump(record.picked, 'read');
  }
  if (record.brief && (record.result !== 'useful' || (record.rank && record.rank > 1))) {
    inbox.push({ brief: record.brief, status: record.status || null, offered: record.offered || [],
      picked: record.picked || null, rank: record.rank ?? null, result: record.result, date: record.date });
  }
}

const signals = {
  schemaVersion: 1,
  generatedFrom: path.basename(input),
  reports: accepted,
  skills: Object.fromEntries([...usage].sort(([a], [b]) => a.localeCompare(b))),
};
fs.writeFileSync(outFile('catalog', 'usage-signals.json'), JSON.stringify(signals, null, 1) + '\n');
fs.writeFileSync(outFile('bench', 'scorecard', 'inbox.json'), JSON.stringify({
  note: 'Unlabeled. Add a brief to briefs.json only after a person writes its accept patterns.',
  briefs: inbox,
}, null, 1) + '\n');
// Gap report: no brief text, only the fixed fields above.
const misses = [...gaps].map(([key, count]) => {
  const [status, domain, action] = key.split('\t');
  return { status, domain, action, count };
}).sort((a, b) => b.count - a.count || a.domain.localeCompare(b.domain) || a.action.localeCompare(b.action));
const byDomain = {};
for (const { domain, count } of misses) byDomain[domain] = (byDomain[domain] || 0) + count;
const neverPicked = [...usage].filter(([, counts]) => counts.offered >= 5 && counts.picked === 0)
  .map(([id, counts]) => ({ id, offered: counts.offered })).sort((a, b) => b.offered - a.offered || a.id.localeCompare(b.id));
const report = {
  generatedFrom: path.basename(input), reports: accepted, dropped, reportsBySource: bySource,
  missesByDomain: Object.fromEntries(Object.entries(byDomain).sort(([, a], [, b]) => b - a)),
  misses, pickedRank: ranks, neverPicked, suggestions,
};
fs.writeFileSync(outFile('bench', 'scorecard', 'gap-report.json'), JSON.stringify(report, null, 1) + '\n');

// Closing the loop: the five most-missed known domains become search phrases for the next
// federation refresh. Phrases are the domain IDs in words, never text from a brief.
const gapQueries = Object.entries(byDomain).filter(([domain]) => domain !== 'unknown').slice(0, 5)
  .map(([domain, count]) => ({ domain, misses: count, query: domain.replace(/-/g, ' ') }));
fs.writeFileSync(outFile('catalog', 'gap-queries.json'), JSON.stringify({
  schemaVersion: 1, generatedFrom: path.basename(input), queries: gapQueries,
}, null, 1) + '\n');

const table = (rows, head) => rows.length ? [head.join(' | '), head.map(() => '---').join(' | '), ...rows.map((row) => row.join(' | '))]
  .map((row) => '| ' + row + ' |').join('\n') : 'None.';
console.log(['# KnackHound gap report', '',
  accepted + ' outcome reports (' + (Object.entries(bySource).map(([name, count]) => count + ' ' + name).join(', ') || 'none') + '), ' + suggestions.length + ' suggestions, ' + misses.reduce((sum, { count }) => sum + count, 0) +
    ' gap counts, ' + dropped + ' records dropped.', '',
  '## Misses by domain and action', '', table(misses.slice(0, 25).map(({ status, domain, action, count }) => [domain, action, status, count]),
    ['Domain', 'Action', 'Status', 'Count']), '',
  '## Where the picked skill sat on the card', '', table(Object.entries(ranks).sort(([a], [b]) => Number(a) - Number(b))
    .map(([rank, count]) => [rank, count]), ['Rank', 'Reports']), '',
  '## Offered at least five times, never picked', '', table(neverPicked.slice(0, 25).map(({ id, offered }) => [id, offered]), ['Skill', 'Offered']), '',
  '## Suggestions queue', '', table(suggestions.map(({ kind, url, note, date }) => [date || '', kind, url, (note || '').replace(/\|/g, '/')]),
    ['Date', 'Kind', 'Link', 'Note']), ''].join('\n'));
console.error(JSON.stringify({ accepted, dropped, skills: usage.size, inbox: inbox.length, suggestions: suggestions.length,
  gapCounts: misses.reduce((sum, { count }) => sum + count, 0) }));
