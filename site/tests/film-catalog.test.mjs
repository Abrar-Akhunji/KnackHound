import assert from "node:assert/strict";
import test from "node:test";
import fallback from "../lib/motion-film-fallback.json" with { type: "json" };
import { catalogReader, installCommand, matchingDirections, parseDirections } from "../lib/motion-film-kit.ts";

test("full and individual commands include only the requested folders", () => {
  const prefix = "npx skills add abrar225/motion-film-kit --project --copy --skill ";
  const directions = parseDirections(fallback);
  assert.equal(installCommand(), prefix + "'*'");
  for (const direction of directions) {
    assert.equal(installCommand(direction), prefix + [direction.name, ...direction.requires].join(" "));
  }
  assert.equal(installCommand(directions.find(d => d.name === "motion-liquid")), prefix + "motion-liquid motion-film-studio");
  assert.equal(installCommand(directions.find(d => d.name === "film-product-tour")), prefix + "film-product-tour");
  assert.equal(matchingDirections(directions, "FLIP-dot")[0].name, "film-kinetic-type");
  assert.equal(matchingDirections(directions, "where to click")[0].title, "Macro Relay");
});

test("reject incomplete lists, duplicate IDs and unsafe shell arguments", () => {
  const row = fallback[0];
  for (const patch of [
    { name: "film-a;echo" }, { name: "../other" }, { requires: ["--global"] },
    { requires: ["motion-a\n"] }, { requires: [row.name] }, { requires: undefined },
    { id: fallback[1].id }, { name: fallback[1].name }, { title: "" }, { terms: "text" },
  ]) {
    assert.throws(() => parseDirections([{ ...row, ...patch }, fallback[1]]));
  }
  assert.throws(() => parseDirections([]));
  assert.throws(() => installCommand({ ...row, requires: ["motion-a && echo"] }));
});

test("shared refresh picks up new directions and keeps the last valid list through an outage", async () => {
  let now = 0;
  let calls = 0;
  let upstream = fallback;
  const read = catalogReader(fallback, async () => {
    calls++;
    if (!upstream) throw Error("offline");
    return upstream;
  }, () => now);
  const [first, second] = await Promise.all([read(), read()]);
  assert.equal(first, second);
  assert.equal(calls, 1);
  assert.equal(first.stale, false);
  const extra = { ...fallback[0], id: 500, name: "film-new", title: "New direction", requires: ["motion-new-helper"] };
  upstream = [extra, ...fallback];
  now += 299999;
  assert.equal((await read()).directions.length, fallback.length);
  now++;
  const fresh = await read();
  assert.equal(fresh.directions.length, fallback.length + 1);
  assert.ok(installCommand(fresh.directions[0]).endsWith("film-new motion-new-helper"));
  now += 300000;
  upstream = null;
  assert.deepEqual(await read(), { ...fresh, stale: true });
  upstream = [{ ...extra, requires: ["*"] }];
  now += 30000;
  assert.deepEqual(await read(), { ...fresh, stale: true });
  upstream = fallback;
  now += 30000;
  assert.deepEqual(await read(), first);
});

test("an offline first request uses the bundled display data and retries after 30 seconds", async () => {
  let now = 0;
  const read = catalogReader(fallback, async () => now ? fallback : [], () => now);
  assert.deepEqual(await read(), { directions: fallback, stale: true });
  now = 29999;
  assert.equal((await read()).stale, true);
  now++;
  assert.equal((await read()).stale, false);
});
