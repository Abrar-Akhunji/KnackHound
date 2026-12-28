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
  }
}
console.log('Server traces exclude restricted skills. MCP includes', approved.size, 'approved curated skills.');
