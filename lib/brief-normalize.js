'use strict';

// Routing-only normalization of a brief. The user's verbatim text is never replaced: callers keep
// it for the handoff and use `routing` only to parse intent. Negations are rewritten, never dropped.

// Hinglish (Hindi written in Latin script mixed with English) detection. A brief qualifies with two
// distinct markers, at least one of them unambiguously Hindi. Words that are also common English
// ("is", "mat", "me") never count, so ordinary English briefs are left untouched.
const strongMarkers = new Set(['karo', 'kijiye', 'karna', 'karein', 'kardo', 'rakho', 'rakhna', 'rakhiye', 'chahiye', 'nahi',
  'nahin', 'nhi', 'sirf', 'mera', 'meri', 'mere', 'hamara', 'hamari', 'hamare', 'mein', 'banao', 'banaiye', 'isse', 'isko',
  'iska', 'badlo', 'badliye', 'likho', 'chhedo', 'hain', 'thoda', 'zara', 'yeh', 'woh', 'kya', 'kaise']);
const weakMarkers = new Set(['kar', 'mat', 'ka', 'ki', 'ke', 'ko', 'aur', 'bana', 'hai', 'ise', 'wala', 'wali', 'ye', 'wo']);
const doVerbs = new Set(['karo', 'kar', 'kijiye', 'karna', 'karein', 'kar do', 'kardo', 'karde', 'kar dijiye']);
const hindiVerbs = { badlo: 'change', badliye: 'change', chhedo: 'touch', likho: 'write', banao: 'build', bana: 'make',
  banaiye: 'build', hatao: 'remove', jodo: 'add', dikhao: 'show', rakho: 'keep', rakhna: 'keep', rakhiye: 'keep' };
const words = { mera: 'my', meri: 'my', mere: 'my', hamara: 'our', hamari: 'our', hamare: 'our', aur: 'and', is: 'this',
  isse: 'it', ise: 'it', isko: 'it', iska: 'its', yeh: 'this', ye: 'this', woh: 'that', wo: 'that', thoda: 'a bit',
  zara: '', ko: '', hai: '', hain: '', please: 'please', accha: 'good', acha: 'good', behtar: 'better' };
const negations = /\b(?:mat|na|nahi|nahin|nhi)\b/i;

const tokens = (text) => text.toLowerCase().match(/[a-z]+/g) || [];
function isHinglish(text) {
  const found = new Set(tokens(text).filter((token) => strongMarkers.has(token) || weakMarkers.has(token)));
  return found.size >= 2 && [...found].some((token) => strongMarkers.has(token));
}
const mapWords = (text) => text.split(/\s+/).filter(Boolean)
  .map((word) => (Object.hasOwn(words, word.toLowerCase()) ? words[word.toLowerCase()] : word)).filter(Boolean).join(' ');

function clause(text) {
  let value = text.trim();
  if (!value) return '';
  // "<object> mat <verb>" or "<action> mat karo": rewrite as "do not <verb> <object>".
  const negated = value.match(/^(.*?)\b(?:mat|na|nahi|nahin|nhi)\s+([a-z]+)(?:\s+(?:karo|kar|kijiye|do))?\s*$/i);
  if (negated) {
    const [, object, verb] = negated;
    const lower = verb.toLowerCase();
    if (doVerbs.has(lower)) return 'do not ' + mapWords(object);
    return 'do not ' + (hindiVerbs[lower] || verb) + (object.trim() ? ' ' + mapWords(object) : '');
  }
  // "sirf X chahiye" / "sirf X": "X only".
  const only = value.match(/^(.*?)\bsirf\s+(.+?)(?:\s+(?:chahiye|hi|ho))?\s*$/i);
  if (only) return [mapWords(only[1]), mapWords(only[2]) + ' only'].filter(Boolean).join(' ');
  // "X chahiye": "I need X".
  const need = value.match(/^(.+?)\s+chahiye\s*$/i);
  if (need) return 'I need ' + mapWords(need[1]);
  // "X rakho": "keep X".
  const keep = value.match(/^(.+?)\s+(?:rakho|rakhna|rakhiye)\s*$/i);
  if (keep) return 'keep ' + mapWords(keep[1]);
  // "<place> mein <object> <english verb> karo": "<verb> <object> in <place>".
  const action = value.match(/^(.+?)\s+([a-z-]+)\s+(?:karo|kar do|kardo|karde|kijiye|karein|kar)\s*$/i);
  if (action) {
    const [, rest, verb] = action;
    const place = rest.match(/^(.+?)\s+(?:mein|me|main)\s+(.+)$/i);
    if (place) return verb + ' ' + mapWords(place[2]) + ' in ' + mapWords(place[1]);
    const owner = rest.match(/^(.+?)\s+(?:ka|ki|ke)\s+(.+)$/i);
    if (owner) return verb + ' ' + mapWords(owner[2]) + ' in ' + mapWords(owner[1]);
    return verb + ' ' + mapWords(rest);
  }
  // "X banao / bana do": "build X" / "make X".
  const build = value.match(/^(.+?)\s+(banao|bana do|bana|banaiye)\s*$/i);
  if (build) return (build[2].toLowerCase().startsWith('bana ') || build[2].toLowerCase() === 'bana' ? 'make ' : 'build ') + mapWords(build[1]);
  return mapWords(value);
}

/**
 * @param {string} brief  verbatim user text
 * @returns {{ routing: string, language: 'en' | 'hinglish', changed: boolean }}
 */
function normalizeBrief(brief) {
  const text = String(brief || '');
  if (!isHinglish(text)) return { routing: text, language: 'en', changed: false };
  const routing = text.split(/(?<=[.;!?])\s+|\n+|,\s+/).map((part) => {
    const end = /[.;!?]$/.test(part.trim()) ? part.trim().slice(-1) : '';
    const body = end ? part.trim().slice(0, -1) : part;
    const out = clause(body);
    return out ? out + (end || '.') : '';
  }).filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  // Safety net: a negation in the original must survive as an English negation.
  if (negations.test(text) && !/\bdo not\b/i.test(routing)) return { routing: text, language: 'hinglish', changed: false };
  return { routing, language: 'hinglish', changed: routing !== text };
}

// Words that carry no subject: a brief made only of these says neither what nor what for.
const vague = new Set(('make makes made it its this that these those better best good great nicer nice improve improved ' +
  'improvement fix fixed help please pls can could would you me my our the a an do does something anything stuff thing ' +
  'things work works look looks more again update change changes redo polish now up just some also bit little lot really ' +
  'very everything all whole here there and or to for of on in with ok okay hey hi kindly want need wanna should is are be ' +
  'am get got way lets let us i we').split(' '));

function needsClarification(brief) {
  const all = tokens(brief);
  return all.length > 0 && all.length <= 12 && all.every((token) => vague.has(token));
}

module.exports = { isHinglish, needsClarification, normalizeBrief };
