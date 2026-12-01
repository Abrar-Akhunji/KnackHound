#!/usr/bin/env node
// Aggregate opt-in outcome reports (JSON lines from KNACKHOUND_OUTCOME_FILE or a collector export).
//
//   node scripts/feedback-report.js outcomes.jsonl
//     writes catalog/usage-signals.json  per-skill counts used as a bounded ranking signal
//     writes bench/scorecard/inbox.json  shared briefs that went badly, for a person to label
//
// Records are re-validated here: anything malformed or naming an unknown skill is dropped,
// because collectors receive input from the public internet.

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { buildRecord, scrub } = require('../lib/feedback');
const { skills } = require('../registry/skills.json');
const { getFederatedSkill } = require('../lib/federation');

const root = path.join(__dirname, '..');
const input = process.argv[2];
if (!input) {
  console.error('Usage: node scripts/feedback-report.js <outcomes.jsonl>');
  process.exit(2);
}
const localIds = new Set(skills.map(({ id }) => id));
const known = (id) => localIds.has(id) || Boolean(getFederatedSkill(id));

const usage = new Map();
const inbox = [];
let accepted = 0;
let dropped = 0;
for (const line of fs.readFileSync(input, 'utf8').split('\n')) {
  if (!line.trim()) continue;
  let record;
  try {
    const raw = JSON.parse(line);
    // Re-run the same validation the server applies, then keep the original day.
    record = { ...buildRecord({ ...raw, consent: true, shareBrief: Boolean(raw.brief) }, known), date: raw.date };
    if (raw.brief) record.brief = scrub(raw.brief);
  } catch {
    dropped += 1;
    continue;
  }
  accepted += 1;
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
fs.writeFileSync(path.join(root, 'catalog', 'usage-signals.json'), JSON.stringify(signals, null, 1) + '\n');
fs.writeFileSync(path.join(root, 'bench', 'scorecard', 'inbox.json'), JSON.stringify({
  note: 'Unlabeled. Add a brief to briefs.json only after a person writes its accept patterns.',
  briefs: inbox,
}, null, 1) + '\n');
console.log(JSON.stringify({ accepted, dropped, skills: usage.size, inbox: inbox.length }));
