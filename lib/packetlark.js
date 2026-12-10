const { createRemoteJWKSet, jwtVerify, SignJWT, importPKCS8 } = require('jose');

const identifier = { type: 'string', pattern: '^[a-zA-Z0-9_-]{1,80}$' };
const object = (properties, required = []) => ({ type: 'object', properties, required, additionalProperties: false });
const check = object({
  method: { enum: ['GET', 'HEAD'] },
  path: { type: 'string', minLength: 1, maxLength: 2048 },
  status: { type: 'integer', minimum: 100, maximum: 599 },
  schema: { type: 'object' },
  maxMs: { type: 'integer', minimum: 1, maximum: 4000 },
}, ['method', 'path']);

const operations = {
  packetlark_list_environments: {
    description: 'List your approved staging environments and saved PacketLark suites. Set up an environment in the PacketLark browser workbench first.',
    inputSchema: object({}),
    scope: 'packetlark:read',
  },
  packetlark_run: {
    description: 'Run a PacketLark suite or one-off GET/HEAD checks against an approved staging environment. Generate a unique requestKey for a new run and reuse it when retrying that run. Report only checks evidenced by the response.',
    inputSchema: {
      ...object({
        environmentId: identifier, suiteId: identifier, requestKey: identifier,
        checks: { type: 'array', minItems: 1, maxItems: 5, items: check },
      }, ['environmentId', 'requestKey']),
      oneOf: [{ required: ['suiteId'] }, { required: ['checks'] }],
    },
    scope: 'packetlark:run',
  },
  packetlark_get_run: {
    description: 'Read the redacted evidence and browser link for one of your PacketLark runs.',
    inputSchema: object({ runId: identifier }, ['runId']),
    scope: 'packetlark:read',
  },
};
const toolDefinitions = Object.entries(operations).map(([name, { description, inputSchema, scope }]) => ({
  name, description, inputSchema,
  annotations: { readOnlyHint: scope === 'packetlark:read', destructiveHint: false, idempotentHint: true, openWorldHint: scope === 'packetlark:run' },
}));

const metadataPath = '/.well-known/oauth-protected-resource/api/mcp';
const keySets = new Map();
const httpsUrl = (value) => {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) throw new Error('Expected an HTTPS service URL.');
  return url;
};

function settings(url) {
  if (process.env.PACKETLARK_MCP_ENABLED !== '1') return null;
  try {
    const resource = httpsUrl(process.env.PACKETLARK_MCP_RESOURCE);
    const issuer = httpsUrl(process.env.PACKETLARK_AUTH0_ISSUER);
    const service = httpsUrl(process.env.PACKETLARK_SERVICE_ORIGIN);
    const privateKey = process.env.PACKETLARK_SERVICE_PRIVATE_KEY_B64;
    if (resource.origin !== url.origin || resource.pathname !== '/api/mcp' ||
        issuer.pathname !== '/' || service.pathname !== '/' || !privateKey) return null;
    return { issuer: issuer.href, resource: resource.href, service: service.origin, privateKey, origin: url.origin };
  } catch {
    return null;
  }
}

function metadata(config) {
  return Response.json({
    resource: config.resource,
    authorization_servers: [config.issuer],
    scopes_supported: ['packetlark:read', 'packetlark:run'],
    bearer_methods_supported: ['header'],
  }, { headers: { 'cache-control': 'public, max-age=60' } });
}

function challenge(config, scope, error, status = 401) {
  return Response.json({ error: error || 'authorization_required' }, {
    status,
    headers: {
      'cache-control': 'no-store',
      'www-authenticate': 'Bearer resource_metadata="' + config.origin + metadataPath + '", scope="' + scope + '"' +
        (error ? ', error="' + error + '"' : ''),
    },
  });
}

async function authorize(request, config, payload) {
  const calls = (Array.isArray(payload) ? payload : [payload])
    .filter((item) => item?.method === 'tools/call' && Object.hasOwn(operations, item.params?.name))
    .map((item) => operations[item.params.name].scope);
  if (!calls.length) return {};
  const required = 'packetlark:read packetlark:run';
  const token = /^Bearer ([^\s,]+)$/i.exec(request.headers.get('authorization') || '')?.[1];
  if (!token) return { response: challenge(config, required) };
  let claims;
  try {
    if (!keySets.has(config.issuer)) {
      keySets.set(config.issuer, createRemoteJWKSet(new URL('.well-known/jwks.json', config.issuer)));
    }
    ({ payload: claims } = await jwtVerify(token, keySets.get(config.issuer), {
      issuer: config.issuer, audience: config.resource, algorithms: ['RS256'],
      requiredClaims: ['sub', 'exp'],
    }));
  } catch {
    return { response: challenge(config, required, 'invalid_token') };
  }
  const scopes = new Set(typeof claims.scope === 'string' ? claims.scope.split(' ') : []);
  if (!calls.every((scope) => scopes.has(scope))) {
    return { response: challenge(config, required, 'insufficient_scope', 403) };
  }
  return { subject: claims.sub, scopes };
}

async function invoke(config, auth, name, args, signal) {
  if (!auth?.subject || !auth.scopes.has(operations[name].scope)) throw new Error('Authorize PacketLark in this MCP client.');
  let response;
  try {
    const key = await importPKCS8(Buffer.from(config.privateKey, 'base64').toString(), 'EdDSA');
    const token = await new SignJWT({ tool: name }).setProtectedHeader({ alg: 'EdDSA' })
      .setIssuer(config.origin).setAudience(config.service).setSubject(auth.subject)
      .setIssuedAt().setExpirationTime('45s').sign(key);
    response = await fetch(config.service + '/internal/mcp', {
      method: 'POST',
      redirect: 'error',
      headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
      body: JSON.stringify({ name, args }),
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(30_000)]) : AbortSignal.timeout(30_000),
    });
  } catch {
    throw new Error('PacketLark did not return a result. Retry with the same requestKey to look up the original run.');
  }
  if (response.status === 401) throw new Error('PacketLark could not verify the service connection.');
  if (response.status >= 500) throw new Error('PacketLark is temporarily unavailable. Retry with the same requestKey.');
  let result;
  try { result = await response.json(); } catch { throw new Error('PacketLark returned an unreadable response.'); }
  if (!response.ok) throw new Error(typeof result.error === 'string' ? result.error : 'PacketLark could not complete this operation.');
  return { content: [{ type: 'text', text: JSON.stringify(result) }], structuredContent: result };
}

module.exports = { toolDefinitions, metadataPath, settings, metadata, authorize, invoke };
