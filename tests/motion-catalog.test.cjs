const assert = require('node:assert/strict');
const test = require('node:test');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { entries, findMotion, getMotion } = require('../lib/motion-catalog');
const { findKitCards, responseBytes } = require('../lib/kit-cards');
const { handleRequest } = require('../lib/kit-http');

test('the exported catalog provides every exact ID, prompt and credit', () => {
  assert.equal(entries.length, new Set(entries.map(({ id }) => id)).size);
  for (const entry of entries) {
    const result = getMotion(entry.id);
    assert.ok(result.license && result.attribution && result.refs.length, entry.id);
    assert.ok(result.prompt.startsWith('# Implement: ' + entry.title), entry.id);
    assert.equal(result.path, '/playbook/' + entry.id);
    if (result.source === 'dithercn') assert.ok(result.links.some(({ url }) => url.includes('opencoredev/dithercn')));
  }
});

test('visual terms and required interaction win without overriding technology constraints', () => {
  const carousel = findMotion({ query: 'curved image carousel', interaction: 'drag', excludeTech: ['WebGL'] });
  assert.equal(carousel.matches[0].id, 'curved-carousel');
  assert.ok(carousel.matches.every((item) => item.interaction.includes('drag')));
  assert.equal(findMotion({ query: 'tunnel zoom', includeTech: ['WebGL'] }).matches[0].id, 'tunnel-zoom');
  assert.ok(!findMotion({ query: 'tunnel zoom', excludeTech: ['WebGL'] }).matches.some(({ id }) => id === 'tunnel-zoom'));
  assert.equal(findMotion({ query: 'button ripple' }).matches[0].id, 'classic-ripple-click');
  assert.equal(findMotion({ query: 'scroll-driven text reveal' }).matches[0].id, 'scroll-text-fill');
  assert.equal(findMotion({ query: 'dither globe with no WebGL' }).matches.some(({ id }) => id === 'dc-dither-globe'), false);
  assert.deepEqual(findMotion({ query: 'shipping invoice reconciliation' }).matches, []);
});

test('motion discovery fits the compact task card and exact prompts are available over HTTP', async () => {
  const card = findKitCards({ task: 'Add a scroll-driven text reveal animation to the website' });
  assert.ok(card.motion?.some((id) => id.includes('text')));
  assert.ok(card.skills.some(({ id }) => id === 'ui-ux/animate'));
  assert.ok(responseBytes(card) <= 2048);
  const result = await handleRequest(new Request('https://example.test/api/kit?motion=dc-dither-image&format=markdown'));
  assert.equal(result.status, 200);
  assert.match(await result.text(), /Attribution: dithercn by Leo \/ OpenCore/);
  const missing = await handleRequest(new Request('https://example.test/api/kit?motion=missing'));
  assert.equal(missing.status, 404);
});

test('motion CLI is available alongside the task kit and handoff commands', () => {
  const cli = (...args) => execFileSync(process.execPath, [path.join(__dirname, '../bin/vibe-skills.js'), ...args], { encoding: 'utf8' });
  assert.equal(JSON.parse(cli('find-motion', 'button ripple')).matches[0].id, 'classic-ripple-click');
  assert.match(JSON.parse(cli('get-motion', 'classic-ripple-click')).prompt, /Implement: Ripple click/);
  const task = 'Add a scroll-driven text reveal animation to the website';
  assert.ok(JSON.parse(cli('use', task)).motion.length);
  assert.match(cli('handoff', task), /get_motion scroll-text-fill/);
});
