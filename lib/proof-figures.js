'use strict';

// Homepage benchmark figures. Every displayed ratio is a {count, total, percent} triple taken from
// one record, so a percentage can never be shown as a count. `checkRatio` is enforced in tests.

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const ratio = ({ count, total, percent }) => ({ count, total, percent: Math.round(percent * 10) / 10 });
const checkRatio = ({ count, total, percent }) => total > 0 && Math.abs(Math.round((1000 * count) / total) / 10 - percent) <= 0.05;

function frozenFigures(final, meta, root = path.join(__dirname, '..')) {
  const { groups: after, baseline: before } = final;
  let routerMatches = false;
  try {
    const current = createHash('sha256').update(fs.readFileSync(path.join(root, 'lib', 'task-kit.js'))).digest('hex');
    routerMatches = current === final.sourceDigests?.['lib/task-kit.js'];
  } catch {
    routerMatches = false;
  }
  return {
    recordedOn: meta.recordedOn,
    commit: meta.commit,
    routerMatches,
    label: routerMatches ? 'Frozen benchmark, current router'
      : `Frozen benchmark recorded ${meta.recordedOn} (commit ${meta.commit}) on an earlier router`,
    briefs: after.all.briefs,
    heldOutBriefs: after.heldOut.briefs,
    confidentWrong: { after: ratio(after.all.confidentWrong), before: ratio(before.all.confidentWrong) },
    heldOutConfidentWrong: { after: ratio(after.heldOut.confidentWrong), before: ratio(before.heldOut.confidentWrong),
      ...(meta.laterHeldOutConfidentWrong ? { later: ratio(meta.laterHeldOutConfidentWrong), laterSource: meta.laterHeldOutConfidentWrong.source } : {}) },
    constraintAdherence: { after: ratio(after.all.constraintAdherence), before: ratio(before.all.constraintAdherence),
      heldOut: ratio(after.heldOut.constraintAdherence) },
    fallbackAccuracy: { after: ratio(after.all.correctNoMatchOrPartial), before: ratio(before.all.correctNoMatchOrPartial) },
    usableKit: { after: ratio(after.all.usableKit), before: ratio(before.all.usableKit) },
    under2KiB: { after: ratio(after.all.responsesUnder2KiB) },
    p50Bytes: { before: before.all.firstResponseBytes.p50, after: after.all.firstResponseBytes.p50 },
    p50Tokens: { before: before.all.firstResponseEstimatedTokens.p50, after: after.all.firstResponseEstimatedTokens.p50 },
  };
}

// Every ratio in a figures object, with its path, for consistency checks.
function ratios(value, at = []) {
  if (!value || typeof value !== 'object') return [];
  if (['count', 'total', 'percent'].every((key) => typeof value[key] === 'number')) return [{ path: at.join('.'), value }];
  return Object.entries(value).flatMap(([key, item]) => ratios(item, [...at, key]));
}

module.exports = { checkRatio, frozenFigures, ratio, ratios };
