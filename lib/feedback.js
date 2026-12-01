'use strict';

// Opt-in outcome reports. Nothing is recorded unless the calling agent sends a report with the
// user's explicit consent AND the operator has configured a sink. The server never correlates
// requests, and stores no IP address, user agent, account or time finer than the day. A brief is
// stored only when the client also sets shareBrief, and then only after PII scrubbing.

const fs = require('node:fs');

const results = ['useful', 'mixed', 'unhelpful'];
const statuses = ['ready', 'partial', 'no_match'];
const maxIds = 12;
const maxBrief = 500;

const scrubRules = [
  [/\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g, '[email]'],
  [/\bhttps?:\/\/\S+/gi, '[url]'],
  [/\b(?:sk|pk|rk)[-_](?:live|test|proj|ant)?[-_]?[A-Za-z0-9_-]{12,}\b/g, '[secret]'],
  [/\b(?:gh[pousr]_|github_pat_|xox[abpr]-|AKIA|ASIA|AIza|ya29\.|glpat-)[A-Za-z0-9_.-]{8,}/g, '[secret]'],
  [/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}/g, '[secret]'],
  [/\b[A-Fa-f0-9]{32,}\b|\b[A-Za-z0-9+/]{40,}={0,2}/g, '[secret]'],
  [/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, '[ip]'],
  [/(?:\/(?:Users|home)\/|[A-Za-z]:\\Users\\)[^\s/\\]+/g, '[path]'],
  [/\+?\d[\d ().-]{6,}\d/g, '[number]'],
  [/(?<![\w.])@[A-Za-z0-9_]{2,}/g, '[handle]'],
];

function scrub(text) {
  let value = String(text).normalize('NFKC').replace(/[\u0000-\u001f\u007f]+/g, ' ');
  for (const [pattern, replacement] of scrubRules) value = value.replace(pattern, replacement);
  value = value.replace(/\s+/g, ' ').trim();
  return Array.from(value).slice(0, maxBrief).join('');
}

/**
 * Validate a report and build the record that would be stored.
 * @param {object} report  { consent, result, ids?, picked?, offered?, status?, read?, brief?, shareBrief? }
 * @param {(id: string) => boolean} known  whether an ID exists in the catalog
 */
function buildRecord(report, known) {
  if (!report || typeof report !== 'object' || Array.isArray(report)) throw new Error('Invalid outcome report.');
  const { consent, result, ids = [], picked, offered, status, read, brief, shareBrief } = report;
  if (consent !== true) throw new Error('Explicit consent is required to share an outcome.');
  const idList = (value) => Array.isArray(value) && value.length <= maxIds &&
    value.every((id) => typeof id === 'string' && id.length <= 150 && known(id));
  if (!results.includes(result) || !idList(ids)) throw new Error('Invalid outcome or reference ID.');
  if (picked !== undefined && (typeof picked !== 'string' || !known(picked))) throw new Error('Invalid picked skill ID.');
  if (offered !== undefined && !idList(offered)) throw new Error('Invalid offered skill IDs.');
  if (status !== undefined && !statuses.includes(status)) throw new Error('Invalid kit status.');
  if (read !== undefined && typeof read !== 'boolean') throw new Error('read must be a boolean.');
  if (shareBrief !== undefined && typeof shareBrief !== 'boolean') throw new Error('shareBrief must be a boolean.');
  if (brief !== undefined && (typeof brief !== 'string' || brief.length > 8000)) throw new Error('Invalid brief.');
  const record = { result, ids: [...new Set(ids)], date: new Date().toISOString().slice(0, 10) };
  if (picked !== undefined) record.picked = picked;
  if (offered !== undefined) {
    record.offered = [...new Set(offered)];
    if (picked !== undefined) record.rank = record.offered.indexOf(picked) + 1 || null;
  }
  if (status !== undefined) record.status = status;
  if (read !== undefined) record.read = read;
  if (shareBrief === true && brief) record.brief = scrub(brief);
  return record;
}

function collectorUrl() {
  const value = process.env.KNACKHOUND_OUTCOME_URL;
  if (!value) return null;
  const url = new URL(value);
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(loopback && url.protocol === 'http:')) {
    throw new Error('KNACKHOUND_OUTCOME_URL must use HTTPS.');
  }
  return url;
}

async function deliver(record, { fetchImpl = fetch } = {}) {
  const file = process.env.KNACKHOUND_OUTCOME_FILE;
  let url;
  try {
    url = collectorUrl();
  } catch (error) {
    return { recorded: false, reason: error.message };
  }
  if (!file && !url) return { recorded: false, reason: 'The operator has disabled outcome collection.' };
  if (file) {
    fs.appendFileSync(file, JSON.stringify(record) + '\n',
      { mode: 0o600, flag: fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_APPEND | fs.constants.O_NOFOLLOW });
  }
  if (url) {
    const headers = { 'content-type': 'application/json' };
    if (process.env.KNACKHOUND_OUTCOME_TOKEN) headers.authorization = 'Bearer ' + process.env.KNACKHOUND_OUTCOME_TOKEN;
    try {
      const response = await fetchImpl(url, { method: 'POST', headers, body: JSON.stringify(record), redirect: 'error',
        signal: AbortSignal.timeout(3000) });
      await response.body?.cancel();
      if (!response.ok) return { recorded: Boolean(file), reason: 'The collector returned HTTP ' + response.status + '.' };
    } catch {
      return { recorded: Boolean(file), reason: 'The collector could not be reached.' };
    }
  }
  return { recorded: true, stored: Object.keys(record) };
}

module.exports = { buildRecord, deliver, scrub, maxBrief };
