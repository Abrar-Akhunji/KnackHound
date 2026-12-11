const { test } = require('node:test');
const assert = require('node:assert/strict');
const { handleRequest } = require('../lib/kit-http');

test('PacketLark uses the existing HTTP transport and challenges protected tools only', async () => {
  const env = {
    PACKETLARK_MCP_ENABLED: '1', PACKETLARK_AUTH0_ISSUER: 'https://issuer.example.com/',
    PACKETLARK_MCP_RESOURCE: 'https://knackhound.example.com/api/mcp',
    PACKETLARK_SERVICE_ORIGIN: 'https://packetlark.example.com',
    PACKETLARK_SERVICE_PRIVATE_KEY_B64: Buffer.from('unneeded-for-anonymous-requests').toString('base64'),
  };
  const existing = Object.fromEntries(Object.keys(env).map((name) => [name, process.env[name]]));
  Object.assign(process.env, env);
  const origin = 'https://knackhound.example.com';
  const handle = (request) => handleRequest(request, undefined, { website: true });
  const call = (method, params) => handle(new Request(origin + '/api/mcp', {
    method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  }));
  try {
    const metaResponse = await handle(new Request(origin + '/.well-known/oauth-protected-resource/api/mcp'));
    assert.equal(metaResponse.status, 200);
    assert.equal((await metaResponse.json()).resource, origin + '/api/mcp');

    const list = await call('tools/list');
    assert.equal(list.status, 200);
    const names = (await list.json()).result.tools.map((tool) => tool.name);
    assert.ok(names.includes('find_kit'));
    assert.ok(names.includes('packetlark_run'));
    const catalog = await call('tools/call', { name: 'get_motion', arguments: { id: "classic-magnetic-button" } });
    assert.equal(catalog.status, 200);
    assert.equal((await catalog.json()).result.isError, undefined);

    for (const name of ['packetlark_list_environments', 'packetlark_run', 'packetlark_get_run']) {
      const protectedCall = await call('tools/call', { name, arguments: {} });
      assert.equal(protectedCall.status, 401);
      assert.match(protectedCall.headers.get('www-authenticate'), /resource_metadata=/);
      assert.match(protectedCall.headers.get('www-authenticate'), /packetlark:read packetlark:run/);
    }
    delete process.env.PACKETLARK_MCP_ENABLED;
    const disabled = await call('tools/list');
    assert.ok(!(await disabled.json()).result.tools.some((tool) => tool.name.startsWith('packetlark_')));
  } finally {
    for (const [name, value] of Object.entries(existing)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});


const { generateKeyPairSync } = require('node:crypto');
const { jwtVerify } = require('jose');
const { invoke } = require('../lib/packetlark');

test('PacketLark forwards a dedicated signed, tool-bound assertion and returns structured evidence', async () => {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const audience = 'https://packetlark.example.com';
  const issuer = 'https://knackhound.example.com';
  const original = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    assert.equal(url, audience + '/internal/mcp');
    assert.equal(options.redirect, 'error');
    const token = options.headers.authorization.slice(7);
    const { payload } = await jwtVerify(token, publicKey, { issuer, audience, algorithms: ['EdDSA'], maxTokenAge: '45s' });
    assert.equal(payload.sub, 'github|123');
    assert.equal(payload.tool, 'packetlark_get_run');
    assert.equal(JSON.parse(options.body).args.runId, 'example-run');
    return Response.json({ runId: 'example-run', status: 'passed', evidence: [] });
  };
  try {
    const result = await invoke({
      origin: issuer, service: audience,
      privateKey: Buffer.from(privateKey.export({ format: 'pem', type: 'pkcs8' })).toString('base64'),
    }, { subject: 'github|123', scopes: new Set(['packetlark:read']) }, 'packetlark_get_run', { runId: 'example-run' });
    assert.equal(result.structuredContent.status, 'passed');
  } finally {
    globalThis.fetch = original;
  }
});
