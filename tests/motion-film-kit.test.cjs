'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { findKitCards } = require('../lib/kit-cards');

const styles = ['paper-theatre', 'single-take', 'type-machine', 'isometric-machine', 'one-line', 'liquid', 'print-riot', 'night-studio'];
const studio = 'media/motion-film-studio';
const all = [studio, ...styles.map((id) => 'media/motion-' + id)];
const ids = (input) => findKitCards(input).skills.map(({ id }) => id);

for (const task of ['Make a launch video for my SaaS product', 'Motion graphics video for a product launch',
  'I want a promo video for my app', 'All my videos look the same, give me a different motion style']) {
  test('offers the studio and all eight styles: ' + task, () => {
    assert.equal(findKitCards({ task }).status, 'ready');
    assert.deepEqual(ids({ task }), all);
  });
}

test('structured motion intent offers the same kit without a second pipeline', () => {
  assert.deepEqual(ids({ task: 'Make a launch video for our product', intent: { actions: ['motion-video'] } }), all);
  assert.deepEqual(ids({ task: 'Make a launch video for our product', workflow: 'motion-video' }), all);
  for (const stage of ['plan', 'design', 'build', 'review']) {
    assert.deepEqual(ids({ task: 'Make a launch video for our product', intent: { actions: ['motion-video', 'graphic-design'], stage, stack: ['Remotion', 'React', 'TypeScript'], deliverables: ['launch video'] } }), all, stage);
  }
});

for (const [task, style] of [
  ['Make a paper cut stop motion brand film', 'paper-theatre'], ['SaaS product demo video with no cuts', 'single-take'],
  ['Create a kinetic typography promo video', 'type-machine'], ['Isometric explainer film of our logistics workflow', 'isometric-machine'],
  ['One line drawing brand film for a clinic', 'one-line'], ['Liquid blob promo video for our voice AI', 'liquid'],
  ['Halftone zine style promo reel for a music event', 'print-riot'], ['Dark cinematic 3D product reveal video', 'night-studio'],
]) {
  test('a named look selects its style: ' + task, () => assert.deepEqual(ids({ task }), [studio, 'media/motion-' + style]));
}

test('footage edits, named renderers and writing keep their own routes', () => {
  for (const task of ['Edit my launch video to 30 seconds', 'Cut this interview footage down to 30 seconds', 'Add subtitles to a product video',
    'Build a promo video with Remotion', 'Write a launch video script', 'Make a stickman explainer video', 'Build a landing page with fluid typography']) {
    assert.ok(!ids({ task }).some((id) => all.includes(id)), task);
  }
});

test('each style ships the files its instructions use', () => {
  const root = path.join(__dirname, '..', 'skills', 'media');
  for (const id of styles) {
    for (const file of ['SKILL.md', 'references/prompt.md', 'assets/film.js', 'assets/score.py', 'assets/fonts.json']) {
      assert.ok(fs.existsSync(path.join(root, 'motion-' + id, file)), id + ' ' + file);
    }
    for (const { file } of JSON.parse(fs.readFileSync(path.join(root, 'motion-' + id, 'assets/fonts.json'), 'utf8'))) {
      assert.ok(fs.existsSync(path.join(root, 'motion-' + id, 'assets/fonts', file)), id + ' ' + file);
    }
  }
  for (const file of ['scripts/new_film.sh', 'assets/starter/render.sh']) {
    assert.ok(fs.statSync(path.join(root, 'motion-film-studio', file)).mode & 0o111, file);
  }
});
