const assert = require('node:assert/strict');
const test = require('node:test');
const { entries } = require('../../catalog/motion-playbook.json');
const { skills } = require('../../registry/skills.json');
const { resources } = require('../../registry/resources.json');

const origin = process.env.KNACKHOUND_TEST_ORIGIN;
if (!origin) throw new Error('Set KNACKHOUND_TEST_ORIGIN to the running production build URL.');

async function text(path) {
  const response = await fetch(origin + path);
  assert.equal(response.status, 200, path);
  return response.text();
}

test('production discovery routes agree on canonical URLs and the complete public inventory', async () => {
  const [home, skillIndex, resourceIndex, playbook, sitemap, robots, guide] = await Promise.all(
    ['/', '/skills', '/resources', '/playbook', '/sitemap.xml', '/robots.txt', '/llms.txt'].map(text),
  );

  for (const [path, html] of [['/', home], ['/skills', skillIndex], ['/resources', resourceIndex], ['/playbook', playbook]]) {
    const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
    assert.ok(canonical, path);
    assert.equal(new URL(canonical).href, new URL(path, origin).href, path);
    assert.ok(html.includes('application/ld+json'), path);
  }
  for (const { id } of skills) {
    const path = '/skills/' + id;
    assert.ok(skillIndex.includes(`href="${path}"`), path);
    assert.ok(sitemap.includes(`<loc>${origin}${path}</loc>`), path);
  }
  for (const { id } of resources) assert.ok(resourceIndex.includes(`id="${id}"`), id);
  for (const { id } of entries) {
    const path = '/playbook/' + id;
    assert.ok(playbook.includes(`href="${path}"`), path);
    assert.ok(sitemap.includes(`<loc>${origin}${path}</loc>`), path);
  }
  assert.doesNotMatch(sitemap, /motion-playbook\/index\.html|preview\.html/);
  assert.ok(robots.includes(`Sitemap: ${origin}/sitemap.xml`));
  assert.match(guide, /find_motion.*get_motion/);
  assert.ok(guide.includes(origin + '/playbook'));
  assert.ok(guide.includes(origin + '/api/mcp'));
  assert.ok(guide.includes(origin + '/mcp'));
  assert.match(home, /"@type":"SoftwareApplication"/);
  assert.match(home, /<link rel="describedby" href="\/llms\.txt" type="text\/plain"/);
});

test('agent discovery serves distinct HTML and Markdown with a public MCP card', async () => {
  const markdown = await fetch(origin, { headers: { accept: 'text/markdown' } });
  assert.equal(markdown.status, 200);
  assert.match(markdown.headers.get('content-type') ?? '', /^text\/markdown/);
  assert.match(await markdown.text(), /^# KnackHound/);

  const html = await fetch(origin, { headers: { accept: 'text/html, text/markdown;q=0' } });
  assert.match(html.headers.get('content-type') ?? '', /^text\/html/);
  assert.match(html.headers.get('link') ?? '', /llms\.txt/);
  const body = await html.text();
  for (const page of ['/about', '/contact', '/terms']) {
    assert.ok(body.includes(`href="${page}"`), page);
    assert.match(await text(page), /<h1/);
  }
  assert.match(body, /"@type":"Organization"/);
  assert.match(await text('/robots.txt'), /Content-Signal: search=yes/);
  assert.match(await text('/sitemap.xml'), /<lastmod>/);

  const card = await fetch(origin + '/.well-known/mcp/server-card.json');
  assert.equal(card.status, 200);
  const server = await card.json();
  assert.equal(server.transport.endpoint, origin + '/api/mcp');
  assert.deepEqual(server.capabilities, { tools: {}, prompts: {} });
});

test('motion pages expose prompts, real attribution and an isolated live demo', async () => {
  const html = await text('/playbook/dc-dither-image');
  assert.match(html, /Leo \/ OpenCore/);
  assert.match(html, /# Implement: Dither image/i);
  assert.match(html, /href="\/motion-playbook\/index\.html#\/c\/dc-dither-image"/);
  assert.ok(html.includes(`rel="canonical" href="${origin}/playbook/dc-dither-image"`));
  for (const file of ['index.html', 'preview.html']) {
    const preview = await fetch(origin + '/motion-playbook/' + file);
    assert.equal(preview.status, 200);
    assert.match(await preview.text(), /<meta name="robots" content="noindex"/);
  }
  const response = await fetch(origin + '/api/kit?motion=dc-dither-image&format=markdown');
  assert.equal(response.status, 200);
  assert.match(await response.text(), /Official Dithercn registry entry/);
});
