'use strict';

// Hybrid catalog retrieval: BM25 over skill metadata fused with semantic similarity
// from the bundled static embedding model. It only proposes candidates. Delivery
// policy, trust scans and project constraints are applied by the caller afterwards.

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { embed, modelInfo } = require('./embedder');
const { mayDeliver } = require('./catalog-policy');
const { listFederated } = require('./federation');
const { rankSkill } = require('./skill-rank');
const { skills } = require('../registry/skills.json');

const indexDirs = [path.join(__dirname, '..', 'catalog', 'search-index'),
  path.join(process.cwd(), 'catalog', 'search-index'), path.join(process.cwd(), '..', 'catalog', 'search-index')];
const k1 = 1.2;
const b = 0.75;
const rrfK = 60;
// Quality rank scales the fused score by at most ±priorWeight/2; it breaks ties, it cannot rescue
// an irrelevant skill. Calibrated on the scorecard tune split.
const priorWeight = Number(process.env.KNACKHOUND_RANK_PRIOR ?? 0.2);

const aliases = [
  [/\bnext\.?js\b/g, 'nextjs'], [/\bnode\.?js\b/g, 'nodejs'], [/\bnuxt\.?js\b/g, 'nuxt'], [/\bvue\.?js\b/g, 'vue'],
  [/\bthree\.?js\b/g, 'threejs'], [/\bp5\.?js\b/g, 'p5js'], [/\bd3\.?js\b/g, 'd3'], [/\bk8s\b/g, 'kubernetes'],
  [/\breact[- ]native\b/g, 'reactnative'], [/\bgithub actions?\b/g, 'githubactions'], [/\bci\/cd\b/g, 'ci cd'],
  [/\bopen ?tofu\b/g, 'opentofu terraform'], [/\bpostgres(?:ql)?\b/g, 'postgres'], [/\bgolang\b/g, 'go'],
  [/\ba11y\b/g, 'accessibility'], [/\bwcag\b/g, 'wcag accessibility'], [/\bllms?\b/g, 'llm'],
  [/\bc\+\+/g, 'cpp'], [/\bc#/g, 'csharp'], [/\.net\b/g, ' dotnet'], [/\bes\|ql\b/g, 'esql'],
];
const stopWords = new Set(('a an and are as at be but by can do does for from get give has have help how i if in into is it its ' +
  'me my of on or our please so some that the their them then this to up us use using want we what when which with ' +
  'without you your need needs make makes build create write add new set setup also any all just like should would could ' +
  'will skill skills agent task tasks project existing work').split(' '));

// Product names that end in "s" are not plurals.
const unstemmed = new Set(['kubernetes', 'redis', 'aws', 'analytics', 'devops', 'sass', 'postgres', 'jenkins', 'canvas',
  'express', 'pandas', 'access', 'status', 'sales', 'news', 'ios', 'macos', 'windows', 'series', 'nuxt', 'kinesis', 'electrons']);
function stem(word) {
  if (word.length <= 3 || /\d/.test(word) || word.endsWith('js') || unstemmed.has(word)) return word;
  if (word.endsWith('ies') && word.length > 4) return word.slice(0, -3) + 'y';
  if (word.endsWith('ing') && word.length > 6) return word.slice(0, -3);
  if (word.endsWith('ed') && word.length > 5) return word.slice(0, -2);
  if (word.endsWith('es') && /(?:sh|ch|x|ss)es$/.test(word)) return word.slice(0, -2);
  if (word.endsWith('s') && !word.endsWith('ss') && !word.endsWith('us') && !word.endsWith('is')) return word.slice(0, -1);
  return word;
}

function analyze(text) {
  let value = String(text || '').toLowerCase();
  for (const [pattern, replacement] of aliases) value = value.replace(pattern, replacement);
  return value.split(/[^a-z0-9]+/).filter((word) => word.length > 1 && !stopWords.has(word)).map(stem);
}

const lastSegment = (id) => id.split('/').at(-1).replace(/-/g, ' ');

function documents() {
  const curated = skills.filter(mayDeliver).map((skill) => ({
    id: skill.id, title: skill.displayName || skill.name, description: skill.description || '',
    tags: skill.tags || [], tools: [], origin: 'curated', license: skill.license, rank: rankSkill(skill).rank,
  }));
  const federated = listFederated().map((entry) => ({
    id: entry.id, title: entry.title || entry.name, description: entry.description || '',
    tags: entry.aliases || [], tools: entry.tools || [], origin: 'federated', license: entry.license,
    trustScore: entry.trustScore, qualityScore: entry.qualityScore, rank: rankSkill(entry).rank,
  }));
  return [...curated, ...federated];
}

// The text that is embedded and digested. Changing it requires rebuilding the index.
const semanticText = (doc) => [doc.title, lastSegment(doc.id), doc.description, doc.tags.join(' '), doc.tools.join(' ')]
  .filter(Boolean).join('. ');

function corpusDigest(docs) {
  const hash = createHash('sha256');
  hash.update(JSON.stringify(modelInfo()));
  for (const doc of docs) hash.update(doc.id + '\0' + semanticText(doc) + '\n');
  return hash.digest('hex');
}

function quantize(vectors, dims) {
  const out = Buffer.alloc(vectors.length * (4 + dims));
  vectors.forEach((vector, row) => {
    let max = 0;
    for (const value of vector) max = Math.max(max, Math.abs(value));
    const scale = max / 127 || 1;
    out.writeFloatLE(scale, row * 4);
    for (let dim = 0; dim < dims; dim += 1) {
      out.writeInt8(Math.max(-127, Math.min(127, Math.round(vector[dim] / scale))), vectors.length * 4 + row * dims + dim);
    }
  });
  return out;
}

function dequantize(buffer, rows, dims) {
  return Array.from({ length: rows }, (_, row) => {
    const scale = buffer.readFloatLE(row * 4);
    const vector = new Float32Array(dims);
    for (let dim = 0; dim < dims; dim += 1) vector[dim] = buffer.readInt8(rows * 4 + row * dims + dim) * scale;
    return vector;
  });
}

function readPrebuilt(digest, count, dims) {
  const dir = indexDirs.find((candidate) => fs.existsSync(path.join(candidate, 'index.json')));
  if (!dir) return null;
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
  if (meta.corpusDigest !== digest || meta.count !== count || meta.dims !== dims) return null;
  const bytes = fs.readFileSync(path.join(dir, 'vectors.bin'));
  if (createHash('sha256').update(bytes).digest('hex') !== meta.vectorsSha256) {
    throw new Error('The search index failed its integrity check.');
  }
  return dequantize(bytes, count, dims);
}

function buildIndex(docs = documents()) {
  const dims = modelInfo().dims;
  const digest = corpusDigest(docs);
  const prebuilt = readPrebuilt(digest, docs.length, dims);
  const vectors = prebuilt || docs.map((doc) => embed(semanticText(doc)));
  // BM25 with field weights: name and ID slug count three times, tags and tools twice.
  const postings = new Map();
  const lengths = docs.map((doc, index) => {
    const weighted = new Map();
    const add = (text, weight) => {
      for (const term of analyze(text)) weighted.set(term, (weighted.get(term) || 0) + weight);
    };
    add(doc.title + ' ' + lastSegment(doc.id), 3);
    add(doc.tags.join(' ') + ' ' + doc.tools.join(' '), 2);
    add(doc.description, 1);
    let length = 0;
    for (const [term, tf] of weighted) {
      length += tf;
      if (!postings.has(term)) postings.set(term, []);
      postings.get(term).push([index, tf]);
    }
    return length;
  });
  const average = lengths.reduce((sum, value) => sum + value, 0) / (lengths.length || 1);
  return { docs, vectors, postings, lengths, average, digest, prebuilt: Boolean(prebuilt), dims };
}

let shared;
const sharedIndex = () => (shared ||= buildIndex());

// Reviewed query synonyms (docs/plans/UNIVERSAL-KIT-PLAN.md, Phase 4). They are added to the query
// only, at half weight, so a synonym can widen recall but never outrank the brief's own words.
const querySynonyms = [
  ['resume', ['cv']], ['cv', ['resume']], ['powerpoint', ['pptx', 'deck']], ['pptx', ['powerpoint']],
  ['slide', ['pptx', 'deck']], ['deck', ['slide', 'pptx']], ['excel', ['xlsx', 'spreadsheet']], ['xlsx', ['excel', 'spreadsheet']],
  ['spreadsheet', ['xlsx']], ['contract', ['agreement']], ['agreement', ['contract']], ['flashcard', ['repetition']],
  ['repetition', ['flashcard']],
].map(([term, related]) => [stem(term), related.map(stem)]);
const synonymWeight = 0.5;
function weightedTerms(terms) {
  const weights = new Map(terms.map((term) => [term, 1]));
  for (const [term, related] of querySynonyms) {
    if (!weights.has(term) || weights.get(term) < 1) continue;
    for (const synonym of related) if (!weights.has(synonym)) weights.set(synonym, synonymWeight);
  }
  return weights;
}

function bm25(index, terms) {
  const scores = new Map();
  const matched = new Map();
  const weights = terms instanceof Map ? terms : new Map([...new Set(terms)].map((term) => [term, 1]));
  for (const [term, weight] of weights) {
    const list = index.postings.get(term);
    if (!list) continue;
    const idf = Math.log(1 + (index.docs.length - list.length + 0.5) / (list.length + 0.5));
    for (const [doc, tf] of list) {
      const norm = tf * (k1 + 1) / (tf + k1 * (1 - b + b * index.lengths[doc] / index.average));
      scores.set(doc, (scores.get(doc) || 0) + weight * idf * norm);
      if (!matched.has(doc)) matched.set(doc, []);
      matched.get(doc).push(term);
    }
  }
  return { scores, matched };
}

/**
 * Rank catalog skills for a free-text query.
 * @param {string} query
 * @param {{ limit?: number, filter?: (doc) => boolean, index?: object }} options
 * @returns {Array<{ id, doc, score, cosine, bm25, terms, lexicalRank, semanticRank }>}
 */
function search(query, { limit = 8, filter, index = sharedIndex() } = {}) {
  const terms = analyze(query);
  const queryVector = embed(query);
  const { scores, matched } = bm25(index, weightedTerms(terms));
  const cosines = index.vectors.map((vector) => {
    let sum = 0;
    for (let dim = 0; dim < index.dims; dim += 1) sum += vector[dim] * queryVector[dim];
    return sum;
  });
  const allowed = (doc) => !filter || filter(index.docs[doc]);
  const lexical = [...scores.entries()].filter(([doc]) => allowed(doc)).sort((x, y) => y[1] - x[1]);
  const semantic = cosines.map((value, doc) => [doc, value]).filter(([doc]) => allowed(doc))
    .sort((x, y) => y[1] - x[1]).slice(0, 200);
  const fused = new Map();
  const ranks = new Map();
  lexical.forEach(([doc], rank) => {
    fused.set(doc, (fused.get(doc) || 0) + 1 / (rrfK + rank + 1));
    ranks.set(doc, { ...(ranks.get(doc) || {}), lexicalRank: rank + 1 });
  });
  semantic.forEach(([doc], rank) => {
    fused.set(doc, (fused.get(doc) || 0) + 1 / (rrfK + rank + 1));
    ranks.set(doc, { ...(ranks.get(doc) || {}), semanticRank: rank + 1 });
  });
  for (const [doc, value] of fused) fused.set(doc, value * (1 + priorWeight * ((index.docs[doc].rank ?? 0.5) - 0.5)));
  return [...fused.entries()].sort((x, y) => y[1] - x[1] || index.docs[x[0]].id.localeCompare(index.docs[y[0]].id))
    .slice(0, limit).map(([doc, score]) => ({
      id: index.docs[doc].id, doc: index.docs[doc], score, cosine: cosines[doc], bm25: scores.get(doc) || 0,
      terms: matched.get(doc) || [], ...ranks.get(doc),
    }));
}

// Cosine similarity between a query and specific catalog skills (unknown IDs are omitted).
function similarities(query, ids, index = sharedIndex()) {
  index.positions ||= new Map(index.docs.map((doc, position) => [doc.id, position]));
  const queryVector = embed(query);
  const out = new Map();
  for (const id of ids) {
    const position = index.positions.get(id);
    if (position === undefined) continue;
    let sum = 0;
    for (let dim = 0; dim < index.dims; dim += 1) sum += index.vectors[position][dim] * queryVector[dim];
    out.set(id, sum);
  }
  return out;
}

// The query's most specific terms (highest IDF among terms the catalog contains), and whether a
// skill contains one of them. A specialist that misses them does not address the brief's need.
function coversRareTerms(query, id, { count = 2, index = sharedIndex() } = {}) {
  index.positions ||= new Map(index.docs.map((doc, position) => [doc.id, position]));
  const position = index.positions.get(id);
  if (position === undefined) return false;
  const rare = [...new Set(analyze(query))].filter((term) => index.postings.has(term))
    .sort((x, y) => index.postings.get(x).length - index.postings.get(y).length || x.localeCompare(y)).slice(0, count);
  return rare.some((term) => index.postings.get(term).some(([doc]) => doc === position));
}

function writeIndex(dir = indexDirs[0]) {
  const docs = documents();
  const dims = modelInfo().dims;
  const vectors = docs.map((doc) => embed(semanticText(doc)));
  const bytes = quantize(vectors, dims);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'vectors.bin'), bytes);
  const meta = {
    schemaVersion: 1, model: modelInfo(), count: docs.length, dims, corpusDigest: corpusDigest(docs),
    vectorsSha256: createHash('sha256').update(bytes).digest('hex'), ids: docs.map(({ id }) => id),
  };
  fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify(meta, null, 1) + '\n');
  return meta;
}

function indexStatus() {
  const docs = documents();
  const dir = indexDirs.find((candidate) => fs.existsSync(path.join(candidate, 'index.json')));
  if (!dir) return { fresh: false, reason: 'missing' };
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
  return { fresh: meta.corpusDigest === corpusDigest(docs) && meta.count === docs.length, count: meta.count, expected: docs.length };
}

module.exports = { analyze, buildIndex, coversRareTerms, documents, indexStatus, search, semanticText, similarities, writeIndex };
