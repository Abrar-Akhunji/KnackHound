'use strict';

// Catch changes to Next's tracing rules before the server bundle is deployed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { skills } = require('../../registry/skills.json');
const { mayDeliver } = require('../../lib/catalog-policy');
const catalog = path.resolve(__dirname, '../../skills');
const server = path.resolve(__dirname, '../.next/server');
const approved = new Set(skills.filter(mayDeliver).map(s => s.id));
const mcp = new Set();
const standalone = path.resolve(server, '../standalone/skills');
const hosted = process.env.KNACKHOUND_HOSTINGER_RUNTIME === '1';

if (hosted) {
  const { config } = require('../.next/required-server-files.json');
  assert.equal(config.output, 'standalone', 'Hostinger must build standalone output');
  assert.equal(config.env.KNACKHOUND_RELEASE, require('../../catalog/counts.json').revision,
    'The hosted build did not load the KnackHound Next.js configuration');
  for (const skill of skills) {
    assert.equal(fs.existsSync(path.join(standalone, skill.id)), approved.has(skill.id),
      'Unexpected standalone distribution for ' + skill.id);
  }
}

for (const file of fs.readdirSync(server, { recursive: true })) {
  if (!file.endsWith('.nft.json')) continue;
  const trace = path.join(server, file);
  const isMcp = file === path.join('app', 'api', 'mcp', 'route.js.nft.json');
  for (const member of JSON.parse(fs.readFileSync(trace, 'utf8')).files) {
    const local = path.relative(catalog, path.resolve(path.dirname(trace), member));
    if (local.startsWith('..' + path.sep) || path.isAbsolute(local)) continue;
    const [domain, name] = local.split(path.sep);
    assert.ok(approved.has(domain + '/' + name), 'Blocked skill in ' + file + ': ' + local);
    if (isMcp) mcp.add(local);
  }
}
for (const id of approved) {
  for (const name of ['SKILL.md', 'SOURCE.json']) {
    assert.ok(mcp.has(path.join(id, name)), 'MCP build missing ' + id + '/' + name);
    if (hosted) assert.ok(fs.existsSync(path.join(standalone, id, name)), 'Standalone build missing ' + id + '/' + name);
  }
}
console.log('Server traces exclude restricted skills. MCP includes', approved.size, 'approved curated skills.');
