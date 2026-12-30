'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');

test('production secrets stay outside tracked files and client configuration', () => {
  const files = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
  const forbidden = /(^|\/)(?:\.env(?:\..+)?|[^/]+\.(?:env|pem|p12|pfx|key)|\.hostinger\/.+|\.secrets\/.+)$/i;
  const exposed = /\b(?:NEXT_PUBLIC_(?:KNACKHOUND_)?(?:DB_PASSWORD|STATS_KEY)|KNACKHOUND_(?:DB_PASSWORD|STATS_KEY)\s*=\s*["']?[a-zA-Z0-9_!@#%+-]{12,})/;
  for (const file of files) {
    if (!/\.env\.(?:example|sample)$/.test(file)) assert.ok(!forbidden.test(file), 'Private configuration path: ' + file);
    if (!/\.(?:ts|tsx|js|mjs|cjs|md|yml|yaml|env|sample|example|json|sh)$/.test(file)) continue;
    const full = path.join(root, file);
    if (!fs.existsSync(full) || fs.lstatSync(full).isSymbolicLink()) continue;
    const source = fs.readFileSync(full, 'utf8');
    assert.ok(!exposed.test(source), 'Possible production credential in ' + file);
    if (/^["']use client["']/.test(source.trim())) {
      assert.ok(!/KNACKHOUND_(DB_PASSWORD|STATS_KEY)/.test(source), 'Server credential referenced in browser code: ' + file);
    }
  }
  const config = require('../site/next.config.js');
  for (const name of ['KNACKHOUND_STATS_KEY', 'KNACKHOUND_DB_PASSWORD']) {
    assert.ok(!Object.hasOwn(config.env, name), 'Private key exposed to client bundle: ' + name);
  }
});
