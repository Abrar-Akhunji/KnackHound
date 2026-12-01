'use strict';

// Pure-JavaScript query encoder for the bundled Model2Vec static embeddings
// (MinishLab potion-base-8M, MIT). It reproduces model2vec's StaticModel.encode:
// BERT normalization and pre-tokenization, WordPiece without special tokens,
// [UNK] removed, mean pooling, then L2 normalization. No native code, no network.

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const modelDirs = [path.join(__dirname, '..', 'models', 'potion-base-8M'),
  path.join(process.cwd(), 'models', 'potion-base-8M'), path.join(process.cwd(), '..', 'models', 'potion-base-8M')];
let cached;

function isControl(code) {
  if (code === 9 || code === 10 || code === 13) return false;
  return /\p{Cc}|\p{Cf}/u.test(String.fromCodePoint(code));
}
const isWhitespace = (char) => /\s/u.test(char);
function isCjk(code) {
  return (code >= 0x4E00 && code <= 0x9FFF) || (code >= 0x3400 && code <= 0x4DBF) || (code >= 0x20000 && code <= 0x2A6DF) ||
    (code >= 0x2A700 && code <= 0x2B73F) || (code >= 0x2B740 && code <= 0x2B81F) || (code >= 0x2B820 && code <= 0x2CEAF) ||
    (code >= 0xF900 && code <= 0xFAFF) || (code >= 0x2F800 && code <= 0x2FA1F);
}
function isPunctuation(char) {
  const code = char.codePointAt(0);
  if ((code >= 33 && code <= 47) || (code >= 58 && code <= 64) || (code >= 91 && code <= 96) || (code >= 123 && code <= 126)) return true;
  return /\p{P}/u.test(char);
}

function normalize(text) {
  let out = '';
  for (const char of text) {
    const code = char.codePointAt(0);
    if (code === 0 || code === 0xFFFD || isControl(code)) continue;
    if (isWhitespace(char)) out += ' ';
    else if (isCjk(code)) out += ' ' + char + ' ';
    else out += char;
  }
  return out.normalize('NFD').replace(/\p{Mn}/gu, '').toLowerCase();
}

function preTokenize(text) {
  const words = [];
  let current = '';
  for (const char of text) {
    if (isWhitespace(char)) {
      if (current) words.push(current);
      current = '';
    } else if (isPunctuation(char)) {
      if (current) words.push(current);
      words.push(char);
      current = '';
    } else current += char;
  }
  if (current) words.push(current);
  return words;
}

function verify(file, expected) {
  const bytes = fs.readFileSync(file);
  if (createHash('sha256').update(bytes).digest('hex') !== expected) {
    throw new Error('Embedding model file failed its integrity check: ' + path.basename(file));
  }
  return bytes;
}

function load() {
  if (cached) return cached;
  const dir = modelDirs.find((candidate) => fs.existsSync(path.join(candidate, 'manifest.json')));
  if (!dir) throw new Error('The bundled embedding model is missing.');
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  const vocabText = verify(path.join(dir, 'vocab.txt'), manifest.files['vocab.txt']).toString('utf8');
  const weights = verify(path.join(dir, 'weights.bin'), manifest.files['weights.bin']);
  const tokens = vocabText.split('\n').slice(0, manifest.rows);
  if (tokens.length !== manifest.rows || weights.length !== manifest.rows * (4 + manifest.dims)) {
    throw new Error('The bundled embedding model has an unexpected size.');
  }
  const vocab = new Map(tokens.map((token, index) => [token, index]));
  const scaleBytes = weights.subarray(0, manifest.rows * 4);
  const scales = new Float32Array(manifest.rows);
  for (let row = 0; row < manifest.rows; row += 1) scales[row] = scaleBytes.readFloatLE(row * 4);
  const rows = new Int8Array(weights.buffer, weights.byteOffset + manifest.rows * 4, manifest.rows * manifest.dims);
  const lengths = tokens.map((token) => [...token].length).sort((a, b) => a - b);
  const middle = lengths.length / 2;
  const median = lengths.length % 2 ? lengths[Math.floor(middle)] : (lengths[middle - 1] + lengths[middle]) / 2;
  cached = { manifest, vocab, scales, rows, dims: manifest.dims, unk: vocab.get(manifest.tokenizer.unkToken),
    medianTokenLength: Math.floor(median) };
  return cached;
}

function wordPiece(word, model) {
  const { vocab, manifest } = model;
  const chars = [...word];
  if (chars.length > manifest.tokenizer.maxInputCharsPerWord) return [model.unk];
  const ids = [];
  let start = 0;
  while (start < chars.length) {
    let end = chars.length;
    let found;
    while (start < end) {
      const piece = (start > 0 ? manifest.tokenizer.continuingSubwordPrefix : '') + chars.slice(start, end).join('');
      if (vocab.has(piece)) {
        found = vocab.get(piece);
        break;
      }
      end -= 1;
    }
    if (found === undefined) return [model.unk];
    ids.push(found);
    start = end;
  }
  return ids;
}

function tokenize(text, model = load()) {
  const limit = model.manifest.maxTokens;
  const clipped = [...String(text)].slice(0, limit * model.medianTokenLength).join('');
  const ids = preTokenize(normalize(clipped)).flatMap((word) => wordPiece(word, model)).filter((id) => id !== model.unk);
  return ids.slice(0, limit);
}

// Returns a unit-length Float32Array, or a zero vector when no token is known.
function embed(text, model = load()) {
  const { dims, rows, scales } = model;
  const ids = tokenize(text, model);
  const out = new Float32Array(dims);
  if (!ids.length) return out;
  for (const id of ids) {
    const scale = scales[id];
    const offset = id * dims;
    for (let dim = 0; dim < dims; dim += 1) out[dim] += rows[offset + dim] * scale;
  }
  let norm = 0;
  for (let dim = 0; dim < dims; dim += 1) {
    out[dim] /= ids.length;
    norm += out[dim] * out[dim];
  }
  norm = Math.sqrt(norm) + 1e-32;
  for (let dim = 0; dim < dims; dim += 1) out[dim] /= norm;
  return out;
}

function modelInfo() {
  const { manifest } = load();
  return { name: manifest.name, revision: manifest.source.revision, dims: manifest.dims, license: manifest.source.license };
}

module.exports = { embed, tokenize, modelInfo, normalize, preTokenize };
