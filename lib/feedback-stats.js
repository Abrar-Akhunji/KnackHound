'use strict';

// Turns stored feedback into the numbers the maintainer acts on (docs/FEEDBACK.md). Pure: it takes
// rows and returns a summary, so it is tested without a database. Nothing here reads or keeps text
// beyond what the rows already hold, and a small sample is always labeled as low confidence.

const lowSample = 20; // below this many reports a rate is shown but marked low confidence
const minOffered = 5; // a skill needs this many offers before "never picked" means anything

const count = (map, key, by = 1) => map.set(key, (map.get(key) || 0) + by);
const sorted = (map, limit = 25) => [...map].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]))).slice(0, limit);
const rate = (part, whole) => whole ? Math.round((part / whole) * 1000) / 10 : null;
const confidence = (n) => n >= lowSample ? 'ok' : 'low';

/**
 * @param {{reports: object[], gaps: {day: string, status: string, domain: string, action: string, n: number}[],
 *   suggestions: object[]}} data  rows from the store
 * @param {{days?: number}} [options]
 */
function summarize({ reports = [], gaps = [], suggestions = [] }, { days = 30 } = {}) {
  const bySource = new Map();
  const byResult = new Map();
  const byDay = new Map();
  const byStatus = new Map();
  const ranks = new Map();
  const picked = new Map();
  const pickedUseful = new Map();
  const offered = new Map();
  const shared = [];
  let useful = 0;
  let firstPick = 0;
  let withRank = 0;
  for (const report of reports) {
    count(bySource, report.source || 'unknown');
    count(byResult, report.result);
    count(byDay, report.day);
    if (report.status) {
      const entry = byStatus.get(report.status) || { reports: 0, useful: 0 };
      entry.reports += 1;
      if (report.result === 'useful') entry.useful += 1;
      byStatus.set(report.status, entry);
    }
    if (report.result === 'useful') useful += 1;
    if (report.picked) for (const id of new Set(report.offered || [])) count(offered, id);
    if (report.picked) {
      count(picked, report.picked);
      if (report.result === 'useful') count(pickedUseful, report.picked);
    }
    if (report.rank !== undefined && report.rank !== null) {
      count(ranks, report.rank);
      withRank += 1;
      if (report.rank === 1) firstPick += 1;
    }
    if (report.brief) shared.push({ day: report.day, result: report.result, status: report.status || null, brief: report.brief });
  }

  const gapTotals = { no_match: 0, partial: 0 };
  const byDomain = new Map();
  const byDomainAction = new Map();
  for (const gap of gaps) {
    gapTotals[gap.status] = (gapTotals[gap.status] || 0) + gap.n;
    count(byDomain, gap.domain, gap.n);
    count(byDomainAction, gap.domain + ' / ' + gap.action, gap.n);
  }
  const gapSum = gapTotals.no_match + gapTotals.partial;

  const neverPicked = [...offered].filter(([id, n]) => n >= minOffered && !picked.has(id))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 25).map(([id, n]) => ({ id, offered: n }));
  const topPicked = sorted(picked, 15).map(([id, n]) => ({ id, picked: n, useful: pickedUseful.get(id) || 0,
    usefulRate: rate(pickedUseful.get(id) || 0, n), confidence: confidence(n) }));

  const insights = [];
  const total = reports.length;
  if (total && total < lowSample) insights.push('Only ' + total + ' reports so far. Treat every rate below as a first impression.');
  if (withRank >= lowSample && rate(firstPick, withRank) < 50) {
    insights.push('The first card item was picked in only ' + rate(firstPick, withRank) + '% of ranked selections. Ranking may not match what agents need.');
  }
  for (const [domain, n] of sorted(byDomain, 5)) {
    if (domain !== 'unknown' && n >= 10 && n / gapSum >= 0.15) {
      insights.push(domain + ' has ' + n + ' partial or unmatched searches (' + rate(n, gapSum) + '% of all misses). Review coverage and filtering there.');
    }
  }
  for (const entry of topPicked) {
    if (entry.picked >= lowSample && entry.usefulRate < 30) {
      insights.push(entry.id + ' is picked often (' + entry.picked + ') but rated useful only ' + entry.usefulRate + '% of the time. Review it.');
    }
  }
  if (neverPicked.length >= 5) insights.push(neverPicked.length + ' skills were offered at least ' + minOffered + ' times and never picked. They may be noise.');
  if (!total && gapSum) insights.push('Gaps recorded without ratings. Check agent reporting and website feedback.');
  const unknown = gaps.filter(g => g.action === 'unknown').reduce((sum, g) => sum + g.n, 0);
  if (unknown) insights.push(unknown + ' of ' + gapSum + ' gaps lack an action. Review intent detection.');
  if (!total && !gapSum) insights.push('No data yet. Reports arrive when agents finish tasks, and counts when a search finds nothing.');

  return {
    window: { days },
    reports: {
      total, useful: useful, usefulRate: rate(useful, total), confidence: confidence(total),
      bySource: Object.fromEntries(sorted(bySource)), byResult: Object.fromEntries(sorted(byResult)),
      byStatus: Object.fromEntries([...byStatus].map(([status, entry]) => [status, { ...entry, usefulRate: rate(entry.useful, entry.reports) }])),
      byDay: Object.fromEntries([...byDay].sort(([a], [b]) => a.localeCompare(b))),
      withRank, firstItemPickedRate: rate(firstPick, withRank), pickedRank: Object.fromEntries([...ranks].sort(([a], [b]) => a - b)),
    },
    topPicked, neverPicked,
    gaps: {
      total: gapSum, noMatch: gapTotals.no_match, partial: gapTotals.partial,
      byDomain: Object.fromEntries(sorted(byDomain)), byDomainAction: sorted(byDomainAction).map(([key, n]) => ({ key, n })),
    },
    suggestions, sharedBriefs: shared.slice(0, 50), insights,
  };
}

/** The same rows as JSON lines, in the shape scripts/feedback-report.js reads. */
function toJsonLines({ reports = [], gaps = [], suggestions = [] }) {
  const lines = [];
  for (const report of reports) {
    const { day, ...rest } = report;
    const clean = Object.fromEntries(Object.entries(rest).filter(([, value]) => value !== null && value !== undefined));
    lines.push({ ...clean, date: day });
  }
  for (const gap of gaps) lines.push({ type: 'gap', date: gap.day, status: gap.status, domain: gap.domain, action: gap.action, count: gap.n });
  for (const item of suggestions) lines.push({ type: 'suggestion', kind: item.kind, url: item.url, note: item.note || undefined, date: item.day });
  return lines.map((line) => JSON.stringify(line)).join('\n') + (lines.length ? '\n' : '');
}

module.exports = { summarize, toJsonLines, lowSample, minOffered };
