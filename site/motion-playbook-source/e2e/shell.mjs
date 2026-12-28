// End-to-end checks of the library shell: search, filters, detail view, playground, prompt, code, copy, zip.
// Needs a built dist/. Usage: node e2e/shell.mjs
import fs from "node:fs";
import { unzipSync } from "fflate";
import { launch, serve, watch } from "./lib.mjs";

const reg = JSON.parse(fs.readFileSync("docs/registry.json", "utf8"));
const s = await serve(4182);
const b = await launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true, permissions: ["clipboard-read", "clipboard-write"] });
await ctx.route("https://fonts.googleapis.com/**", (route) => route.fulfill({ contentType: "text/css", body: "" }));
const checks = [];
const ok = (name, pass, detail = "") => {
  checks.push({ name, pass: !!pass, detail });
  if (!pass) console.log("FAIL", name, detail);
};

const p = await ctx.newPage();
const errs = watch(p);
await p.goto(s.url);
const tiles = p.locator("article.fx-tile[data-id]");
await tiles.first().waitFor();

/* ---- library: counts, search, filters ---- */
const cntText = await p.textContent("#cnt");
ok("library shows the full count", cntText.includes(String(reg.length)), cntText);
const visible = () => tiles.filter({ visible: true }).evaluateAll((cards) => cards.map((card) => card.dataset.id));
const allIds = await visible();
ok("every entry has exactly one card", reg.length === allIds.length && reg.every((e) => allIds.includes(e.id)), `${allIds.length} cards`);
const reset = p.locator("#clr");

await p.fill("#q", "carousel");
await reset.waitFor();
const v = await visible();
ok("search 'carousel' finds carousel effects", v.includes("curved-carousel") && v.includes("stacked-carousel") && v.length < allIds.length, v.join(","));
await p.fill("#q", "nonexistent-zzz");
await p.locator("#none").waitFor();
ok("search with no match shows the empty state", (await visible()).length === 0);
await reset.click();
await reset.waitFor({ state: "hidden" });
ok("reset restores all entries", (await visible()).length === reg.length && (await p.inputValue("#q")) === "");

for (const [sel, val, expect] of [
  ["#f-source", "oversight", 21],
  ["#f-source", "video", 36],
  ["#f-source", "dithercn", 63],
  ["#f-group", "sections", null],
  ["#f-difficulty", "advanced", null],
  ["#f-interaction", "scroll", null],
  ["#f-tech", null, null],
]) {
  let chosen = val;
  if (sel === "#f-tech") chosen = await p.$eval("#f-tech", (el) => [...el.options].map((o) => o.value).find((x) => x && /webgl|three/i.test(x)) || [...el.options][1].value);
  await p.selectOption(sel, chosen);
  await reset.waitFor();
  const ids = (await visible()).filter((id) => reg.some((e) => e.id === id));
  const label = `filter ${sel}=${chosen}`;
  if (expect != null) ok(label + ` shows ${expect}`, ids.length === expect, `got ${ids.length}`);
  else ok(label + " narrows the list", ids.length > 0 && ids.length < allIds.length, `got ${ids.length}`);
  await reset.click();
  await reset.waitFor({ state: "hidden" });
}

await p.close();

/* ---- detail view per kind ---- */
const targets = [
  ["hero-split", "section (DOM)"],
  ["story-focus", "scroll story (canvas)"],
  ["tunnel-zoom", "video effect (WebGL)"],
  ["features-section", "multi-variant section"],
  ["dc-dither-image", "Dithercn (React)"],
];
for (const [id, label] of targets) {
  console.log("Checking", id);
  const d = await ctx.newPage();
  const e2 = watch(d);
  await d.addInitScript(() => {
    window.addEventListener("message", ({ source, origin, data }) => {
      if (origin === location.origin && source === document.querySelector(".dv iframe.pv-iframe")?.contentWindow && data?.pb === 1 && data.type === "ready") {
        window.previewReady = data.id;
      }
    });
  });
  await d.goto(`${s.url}#/c/${id}`);
  const iframe = await d.waitForSelector(".dv:not([hidden]) iframe.pv-iframe");
  const entry = reg.find((e) => e.id === id);
  await d.waitForFunction((id) => window.previewReady === id, entry.previewId ?? id);
  const frame = await iframe.contentFrame();
  await frame.locator("#stage > *").first().waitFor({ state: "attached" });
  ok(`${label}: detail opens with a live iframe`, true);
  // Verify the selected value actually arrives in the isolated preview.
  const variant = entry.origin === "dither";
  const control = d.locator(variant ? "#variant" : "#pg select[data-k]").first();
  const key = await control.getAttribute("data-k");
  const previous = await control.inputValue();
  await frame.evaluate(() => {
    window.addEventListener("message", ({ source, origin, data }) => {
      if (origin !== location.origin || source !== parent || data?.pb !== 1) return;
      if (data.type === "variant" || data.type === "update") window.playgroundUpdate = data;
    });
  });
  const [value] = await control.selectOption({ index: await control.evaluate((el) => el.selectedIndex === 0 ? 1 : 0) });
  await frame.waitForFunction(({ key, value, variant }) => {
    const state = window.playgroundUpdate;
    return variant ? state?.value === value : state?.params?.[key] === value;
  }, { key, value, variant });
  ok(`${label}: playground control reaches the preview`, value !== previous);
  // prompt
  await d.click("#t-prompt");
  await d.waitForSelector("#ptxt");
  const ptxt = await d.textContent("#ptxt");
  ok(`${label}: prompt is self-contained and non-trivial`, ptxt.length > 800 && /Objective|OBJECTIVE|objective/.test(ptxt), `${ptxt.length} chars`);
  const agents = await d.$$eval("[data-agent]", (a) => a.map((x) => x.dataset.agent));
  ok(`${label}: four agent variants`, agents.length === 4, agents.join(","));
  const prompts = new Set();
  for (const a of agents) {
    await d.click(`[data-agent="${a}"]`);
    prompts.add(await d.textContent("#ptxt"));
  }
  ok(`${label}: agent variants differ`, prompts.size >= 3, `${prompts.size} distinct`);
  await d.click('#p-prompt [data-act="copy-prompt"]');
  await d.waitForFunction(async () => await navigator.clipboard.readText() === document.querySelector("#ptxt").textContent);
  const clip = await d.evaluate(() => navigator.clipboard.readText());
  ok(`${label}: copy prompt writes to the clipboard`, clip.length > 800 && clip === (await d.textContent("#ptxt")), `${clip.length} chars`);
  // code
  await d.click("#t-code");
  await d.waitForSelector("#p-code .ftabs button", { timeout: 15000 });
  const files = await d.$$eval("#p-code .ftabs button", (a) => a.map((x) => x.textContent));
  ok(`${label}: code tab lists files`, files.length >= 1, files.join(", "));
  await d.click('#p-code [data-act="copy-all"]');
  await d.waitForFunction(async (previous) => await navigator.clipboard.readText() !== previous, clip);
  const all = await d.evaluate(() => navigator.clipboard.readText());
  ok(`${label}: copy all code`, all.length > 500 && (/export function mount|export default|export function/.test(all)), `${all.length} chars`);
  const hasHl = await d.$eval("#p-code pre code", (c) => c.querySelectorAll("span").length > 5);
  ok(`${label}: code is syntax-highlighted`, hasHl);
  const [dl] = await Promise.all([d.waitForEvent("download", { timeout: 15000 }), d.click('#p-code [data-act="dl-zip"]')]);
  const path = await dl.path();
  const zip = unzipSync(new Uint8Array(fs.readFileSync(path)));
  const names = Object.keys(zip);
  ok(`${label}: zip bundle has files and an install note`, names.length >= 2 && names.some((n) => /readme|install/i.test(n)), names.slice(0, 6).join(", "));
  // docs
  await d.click("#t-docs");
  const docs = await d.textContent("#p-docs");
  ok(`${label}: docs show license and attribution`, /licen[sc]e/i.test(docs) && /attribution|source|recreat|original|dithercn/i.test(docs));
  if (e2.length) ok(`${label}: no console errors`, false, e2.slice(0, 2).join(" | "));
  else ok(`${label}: no console errors`, true);
  await d.close();
}

if (errs.length) ok("library page has no console errors", false, errs.slice(0, 3).join(" | "));
else ok("library page has no console errors", true);
await b.close();
await s.stop();
const bad = checks.filter((c) => !c.pass);
fs.mkdirSync("docs/test-results", { recursive: true });
fs.writeFileSync("docs/test-results/shell.json", JSON.stringify({ total: checks.length, failed: bad.length, checks }, null, 1));
console.log(`shell: ${checks.length - bad.length}/${checks.length} checks passed`);
process.exit(bad.length ? 1 : 0);
