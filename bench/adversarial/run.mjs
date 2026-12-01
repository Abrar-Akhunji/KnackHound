// Open-world routing check: is the READY pick correct, and does the router abstain when nothing fits?
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: { split: { type: 'string' }, detail: { type: 'boolean' } } });
const require = createRequire(new URL('../../package.json', import.meta.url));
const { findKit } = require('./lib/task-kit.js');
const { briefs } = JSON.parse(readFileSync(new URL('./briefs.json', import.meta.url), 'utf8'));

const rows = briefs.filter(({ split }) => !values.split || split === values.split).map((gold) => {
  const kit = findKit({ task: gold.brief });
  const ready = kit.status === 'ready';
  const accept = gold.accept && new RegExp(gold.accept);
  const hit = Boolean(accept) && kit.skills.some(({ id }) => accept.test(id));
  const shortlisted = Boolean(accept) && (kit.candidates || []).some(({ id }) => accept.test(id));
  const outcome = ready ? (hit ? 'correct' : 'wrong') : (!accept || gold.abstainOk ? 'abstained' : 'missed');
  return { ...gold, status: kit.status, outcome, shortlisted, picks: kit.skills.map(({ id }) => id) };
});

const count = (outcome) => rows.filter((row) => row.outcome === outcome).length;
if (values.detail) {
  for (const row of rows) {
    console.log(row.outcome.padEnd(9), row.status.padEnd(8), row.brief.slice(0, 70).padEnd(70), row.picks.join(' ').slice(0, 90));
  }
}
const fits = rows.filter(({ accept }) => accept);
console.log(JSON.stringify({
  split: values.split || 'all', briefs: rows.length,
  confidentWrong: count('wrong'), correctReady: count('correct'), correctAbstain: count('abstained'), missedRequired: count('missed'),
  shortlistRecall: fits.length ? fits.filter((row) => row.outcome === 'correct' || row.shortlisted).length + '/' + fits.length : null,
}));
