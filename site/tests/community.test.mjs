import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { parseDraft, transition, githubSkill } from "../lib/community.ts";

const groups = { skill: [{ id: "media" }], resource: [{ id: "agent-efficiency" }] };
const skill = {
  kind: "skill", title: "Test skill", category: "media",
  url: "https://github.com/abrar225/motion-film-kit/tree/main/skills/film-product-tour",
  description: "A test of manual review and source inspection.",
};

test("public input cannot select a status, include private links or mix categories", () => {
  const draft = parseDraft({ ...skill, status: "approved", reason: randomUUID() }, groups);
  assert.equal(draft.status, undefined);
  assert.equal(draft.reason, undefined);
  assert.equal(githubSkill(new URL(skill.url)).file, "skills/film-product-tour/SKILL.md");
  const userInfo = new URL("https://example.org/");
  userInfo.username = randomUUID();
  userInfo.password = randomUUID();
  const privateUrls = ["access_token", "api%5Fkey", "%70assword", "session", "sig"].map(
    key => "https://example.org/?" + key + "=" + randomUUID());
  for (const url of ["https://127.0.0.1/private", "https://localhost", "https://[::1]", "http://example.org",
    userInfo.href, "https://host.local/", ...privateUrls, "javascript:alert(1)"]) {
    assert.throws(() => parseDraft({ ...skill, kind: "resource", category: "agent-efficiency", url }, groups));
  }
  for (const patch of [{ category: "other" }, { title: "\u001b[1m" }, { url: "https://github.com.fake.com/u/r" },
    { url: "https://github.com/org/repo/blob/main/README.md" }, { url: "https://github.com/org/repo/tree/main/a%2Fb" }]) {
    assert.throws(() => parseDraft({ ...skill, ...patch }, groups));
  }
});

test("archived entries need a fresh review before republication", () => {
  assert.equal(transition("pending", "approve"), "approved");
  assert.equal(transition("pending", "reject"), "archived");
  assert.equal(transition("approved", "archive"), "archived");
  assert.equal(transition("archived", "restore"), "pending");
  assert.throws(() => transition("archived", "approve"));
  assert.throws(() => transition("approved", "approve"));
});

// Opt in only against a disposable local database. Never write test records on the live site.
const origin = process.env.KNACKHOUND_TEST_ORIGIN || "";
const enabled = process.env.KH_REVIEW_TEST === "1" && /^http:\/\/127\.0\.0\.1:\d+$/.test(origin);
test("private queue, concurrent decisions, instant publication, search and archive", { skip: !enabled }, async () => {
  const id = randomUUID();
  const resource = { ...skill, kind: "resource", category: "agent-efficiency", title: id, url: "https://example.org/" + id };
  const endpoint = origin + "/api/reviewed";
  const admin = origin + "/api/admin/submissions";
  const auth = { authorization: "Bearer " + process.env.KNACKHOUND_STATS_KEY };
  const post = (url, value, headers = {}) => fetch(url, {
    method: "POST", redirect: "error", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(value),
  });
  const results = async () => (await fetch(endpoint + "?q=" + id)).json();
  assert.equal((await fetch(admin)).status, 401);
  assert.equal((await post(admin, {}, { ...auth, origin: "https://other.example" })).status, 403);
  assert.equal((await post(endpoint, { ...resource, description: "x".repeat(9000) })).status, 413);
  for (let n = 0; n < 2; n++) assert.equal((await post(endpoint, { ...resource, status: "approved" })).status, 202);
  assert.equal((await results()).total, 0);
  const rows = (await (await fetch(admin, { headers: auth, redirect: "error" })).json()).items.filter(x => x.title === id);
  assert.equal(rows.length, 1);
  const entry = rows[0];
  const decide = (action, version, reason = "only the admin sees this") =>
    post(admin, { action, version, id: entry.id, reason }, auth);
  const decisions = await Promise.all([decide("approve", 1), decide("reject", 1)]);
  assert.deepEqual(decisions.map(r => r.status).sort(), [200, 409]);
  let version = 2;
  if (decisions[1].ok) {
    assert.equal((await decide("restore", version++)).status, 200);
    assert.equal((await decide("approve", version++)).status, 200);
  }
  const data = await results();
  assert.equal(data.total, 1);
  assert.equal(data.items[0].url, resource.url);
  assert.equal(data.items[0].reason, undefined);
  const mcp = async () => (await (await post(origin + "/api/mcp", {
    id: 1, jsonrpc: "2.0", method: "tools/call", params: { name: "search_reviewed", arguments: { q: id } },
  }, { accept: "application/json, text/event-stream" })).json()).result.structuredContent;
  assert.equal((await mcp()).total, 1);
  assert.equal((await decide("archive", version, "")).status, 400);
  assert.equal((await decide("archive", version)).status, 200);
  assert.equal((await results()).total, 0);
  assert.equal((await mcp()).total, 0);
  assert.equal((await decide("approve", version + 1)).status, 409);
});
