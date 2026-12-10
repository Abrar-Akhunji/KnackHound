const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, writeFileSync, readFileSync, readdirSync, rmSync } = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { handoff, handoffLimit, getSkill, reportOutcome, getResource, makeLock, verifyLock } = require('../lib/kit-delivery');
const { handleRequest } = require('../lib/kit-http');
const { skills } = require('../registry/skills.json');
const { mayDeliver } = require('../lib/catalog-policy');
const script = path.resolve(__dirname, '../bin/knackhound.js');
const publicId = 'frontend/frontend-design';
const restricted = skills.find(s => !mayDeliver(s));
const ref = { id: publicId, license: 'Apache-2.0' };
const kit = { status:'ready', skills:[ref], stages:[{id:'verify',check:'Check keyboard focus.'}], resources:[getResource('mdn')] };

function temp(t) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'kit-delivery-'));
  t.after(() => rmSync(dir, {recursive:true,force:true}));
  return dir;
}

test('unknown licenses are metadata-only in reads, asset reads, HTTP archives and explicit export', async t => {
  const dir = temp(t);
  for (const file of [undefined,'guide.md']) {
    const value = await getSkill(restricted.id,file);
    assert.equal(value.delivery,'metadata-only');
    assert.equal(value.instructions,undefined);
    assert.equal(value.content,undefined);
  }
  const response = await handleRequest(new Request('http://localhost/api/kit?'+new URLSearchParams({id:restricted.id,format:'archive'})));
  assert.ok(response.status >= 400);
  const result = spawnSync(process.execPath,[script,'export','--target','agents','--ids',restricted.id,'--out',dir]);
  assert.notEqual(result.status,0);
  assert.deepEqual(readdirSync(dir),[]);
});

test('text handoff keeps checks, links, and instruction IDs when the UTF-8 budget is exhausted', async () => {
  const text = await handoff({...kit, skills:[ref,{id:'engineering-ops/systematic-debugging',license:'MIT'}]});
  assert.ok(Buffer.byteLength(text)<=handoffLimit);
  assert.match(text,/Check keyboard focus/);
  assert.match(text,/https:/);
  assert.ok(text.includes(publicId));
  assert.match(text,/Truncated/);
});

test('lock verifies exact selections, rejects altered pins and refuses overwrites', t => {
  const dir = temp(t);
  const lock = makeLock(kit);
  assert.ok(verifyLock(lock).verified);
  lock.skills[0].sha256 = '0'.repeat(64);
  assert.throws(() => verifyLock(lock), /differ/);
  writeFileSync(path.join(dir,'knackhound.lock.json'),'user-owned');
  const result=spawnSync(process.execPath,[script,'use','Redesign my portfolio website','--lock'],{cwd:dir});
  assert.notEqual(result.status,0);
  assert.equal(readFileSync(path.join(dir,'knackhound.lock.json'),'utf8'),'user-owned');
});

test('feedback collection needs an enabled operator sink, and the task text needs consent', async t => {
  const old = process.env.KNACKHOUND_OUTCOME_FILE;
  delete process.env.KNACKHOUND_OUTCOME_FILE;
  t.after(()=>{if(old===undefined) delete process.env.KNACKHOUND_OUTCOME_FILE; else process.env.KNACKHOUND_OUTCOME_FILE=old;});
  // Metadata needs no consent; task text does.
  await assert.rejects(reportOutcome({result:'useful',brief:'my task'}),/consent/);
  await assert.rejects(reportOutcome({result:'useful',shareBrief:true}),/consent/);
  await assert.rejects(reportOutcome({consent:'yes',result:'useful'}),/boolean/);
  const args={consent:true,result:'useful',ids:[publicId]};
  assert.equal((await reportOutcome(args)).recorded,false);
  const dest=path.join(temp(t),'outcomes.jsonl');
  process.env.KNACKHOUND_OUTCOME_FILE=dest;
  assert.ok((await reportOutcome(args)).recorded);
  const saved=JSON.parse(readFileSync(dest,'utf8'));
  assert.deepEqual(Object.keys(saved).sort(),['date','ids','result','source']);
  assert.equal(saved.source,'agent');
});

test('an agent can report on a Motion Playbook animation without asking the user, and cannot set its own source', async t => {
  const old = process.env.KNACKHOUND_OUTCOME_FILE;
  t.after(()=>{if(old===undefined) delete process.env.KNACKHOUND_OUTCOME_FILE; else process.env.KNACKHOUND_OUTCOME_FILE=old;});
  const dest=path.join(temp(t),'motion.jsonl');
  process.env.KNACKHOUND_OUTCOME_FILE=dest;
  const motionId=require('../lib/motion-catalog').entries[0].id;
  assert.ok((await reportOutcome({result:'useful',picked:motionId,offered:[motionId],ids:[motionId]})).recorded);
  await assert.rejects(reportOutcome({result:'useful',picked:'not-an-animation'}),/picked/);
  // A sender-supplied source is ignored: the server sets it from the channel.
  assert.ok((await reportOutcome({result:'mixed',source:'site'})).recorded);
  const lines=readFileSync(dest,'utf8').trim().split('\n').map((line)=>JSON.parse(line));
  assert.equal(lines.length,2);
  assert.equal(lines[0].picked,motionId);
  assert.equal(lines[0].brief,undefined);
  assert.deepEqual(lines.map((line)=>line.source),['agent','agent']);
});

test('feedback records the pick and its rank, and a brief only when shared and scrubbed', async t => {
  const old = process.env.KNACKHOUND_OUTCOME_FILE;
  const dest = path.join(temp(t), 'outcomes.jsonl');
  process.env.KNACKHOUND_OUTCOME_FILE = dest;
  t.after(()=>{if(old===undefined) delete process.env.KNACKHOUND_OUTCOME_FILE; else process.env.KNACKHOUND_OUTCOME_FILE=old;});
  const brief = 'Fix login for jane@example.com at https://intranet.acme.test, key sk-live-abcdef1234567890XYZ, call +1 415 555 0100, see /Users/jane/app';
  const base = { consent: true, result: 'mixed', picked: publicId, offered: ['engineering-ops/code-review', publicId], status: 'ready', read: true };
  await reportOutcome({ ...base, brief });
  await reportOutcome({ ...base, brief, shareBrief: true });
  const [first, second] = readFileSync(dest, 'utf8').trim().split('\n').map((line) => JSON.parse(line));
  assert.equal(first.brief, undefined);
  assert.equal(first.rank, 2);
  assert.equal(first.read, true);
  for (const secret of ['jane@example.com', 'intranet.acme.test', 'sk-live', '415 555', '/Users/jane']) assert.ok(!second.brief.includes(secret), secret);
  assert.match(second.brief, /\[email\].*\[url\].*\[secret\].*\[number\].*\[path\]/);
  await assert.rejects(reportOutcome({ ...base, picked: 'not/a-real-skill' }), /picked/);
  await assert.rejects(reportOutcome({ ...base, offered: ['../../etc/passwd'] }), /offered/);
});

test('the outcome collector must be HTTPS and failures never throw to the agent', async t => {
  const saved = { url: process.env.KNACKHOUND_OUTCOME_URL, file: process.env.KNACKHOUND_OUTCOME_FILE };
  delete process.env.KNACKHOUND_OUTCOME_FILE;
  t.after(() => {
    for (const [key, name] of [['url', 'KNACKHOUND_OUTCOME_URL'], ['file', 'KNACKHOUND_OUTCOME_FILE']]) {
      if (saved[key] === undefined) delete process.env[name]; else process.env[name] = saved[key];
    }
  });
  const args = { consent: true, result: 'useful', ids: [publicId] };
  process.env.KNACKHOUND_OUTCOME_URL = 'http://collector.example/outcomes';
  assert.equal((await reportOutcome(args)).recorded, false);
  process.env.KNACKHOUND_OUTCOME_URL = 'https://collector.example/outcomes';
  const sent = [];
  const ok = await reportOutcome(args, { fetchImpl: async (url, init) => { sent.push([String(url), init]); return new Response(null, { status: 204 }); } });
  assert.equal(ok.recorded, true);
  assert.equal(sent[0][1].redirect, 'error');
  assert.deepEqual(Object.keys(JSON.parse(sent[0][1].body)).sort(), ['date', 'ids', 'result', 'source']);
  const down = await reportOutcome(args, { fetchImpl: async () => { throw new Error('offline'); } });
  assert.equal(down.recorded, false);
});
