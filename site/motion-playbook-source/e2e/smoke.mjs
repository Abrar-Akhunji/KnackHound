// Smoke test of every isolated preview. Usage:
//   node e2e/smoke.mjs [--all] [--group=sections] [--origin=effect|dither|legacy] [--mobile] [--reduced] [--limit=N] [--conc=4]
// Needs docs/registry.json (WRITE_COVERAGE=1 npx vitest run) and a built dist/.
import fs from "node:fs";
import { forEachPreview, launch, serve, watch } from "./lib.mjs";

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v = "1"] = a.replace(/^--/, "").split("="); return [k, v]; }));
const all = JSON.parse(fs.readFileSync("docs/registry.json", "utf8"));
let list = all.filter((e) => args.all || args.origin === "legacy" || e.origin !== "legacy");
if (args.group) list = list.filter((e) => e.group === args.group);
if (args.origin) list = list.filter((e) => e.origin === args.origin);
if (args.limit) list = list.slice(0, +args.limit);
if (!list.length) throw new Error("No Playbook entries match the requested smoke test.");
const mobile = !!args.mobile;
const reduced = !!args.reduced;
const conc = +(args.conc ?? 4);
if (!Number.isInteger(conc) || conc < 1) throw new Error("Expected a positive integer for --conc.");

const s = await serve(Number(args.port || 4181));
const b = await launch();
const ctx = await b.newContext({
  viewport: mobile ? { width: 375, height: 700 } : { width: 900, height: 560 },
  reducedMotion: reduced ? "reduce" : "no-preference",
  deviceScaleFactor: mobile ? 2 : 1,
  hasTouch: mobile,
  isMobile: mobile,
});
// Make the rendering and screenshot checks independent of the Google Fonts connection.
await ctx.route("https://fonts.googleapis.com/**", (route) => route.fulfill({ contentType: "text/css", body: "" }));
const results = [];
// a blank page of the same size sets the floor for "something was drawn"
const bp = await ctx.newPage();
await bp.setContent('<body style="margin:0;background:#fdfdfc"></body>');
const blank = (await bp.screenshot({ type: "jpeg", quality: 60 })).length;
if (list.some((e) => e.render === "webgl")) {
  // Initialize the software renderer outside the first effect's load budget.
  // The separate budget suite exercises the unavailable-WebGL fallback.
  const available = await bp.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl || gl.isContextLost()) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  });
  if (!available) throw new Error("WebGL 2 is unavailable in the preview browser.");
}
await bp.close();

async function one(e) {
  const p = await ctx.newPage();
  const errs = watch(p);
  const r = { id: e.id, kind: e.render, origin: e.origin, ok: true, notes: [] };
  try {
    if (e.origin === "legacy") {
      await p.goto(s.url);
      const card = p.locator(`article.fx-tile[data-id="${e.id}"]`);
      await card.waitFor();
      const stage = card.locator(".st[data-i]");
      if (await stage.count()) {
        await stage.evaluate((node) => node.scrollIntoView({ block: "center", behavior: "instant" }));
        await stage.locator(":scope > *").first().waitFor({ state: "attached", timeout: 6000 });
        if (reduced && await stage.getAttribute("data-running") !== null) r.notes.push("classic preview animates under reduced motion");
      } else if (!(await card.locator(".st[data-concept] code").allTextContents()).some((text) => text.trim())) {
        r.notes.push("classic card is missing both a demo and concept documentation");
      }
    } else {
      await p.goto(`${s.url}preview.html?id=${e.previewId}&k=${e.render}&theme=light`, { waitUntil: "load" });
      const stage = p.locator("#stage");
      await stage.locator(":scope > *").first().waitFor({
        state: "attached", timeout: e.render === "webgl" ? 90000 : 30000,
      });
      const failure = await stage.getByText(/^Preview failed:/).allTextContents();
      if (failure.length) throw new Error(failure.join(" "));
      if (e.render === "webgl" && !(await stage.locator("canvas").count())) {
        throw new Error("WebGL preview did not create a canvas.");
      }
      // Let the animation advance before comparing its screenshot to a blank page.
      await p.waitForTimeout(e.render === "react" || e.render === "webgl" ? 2200 : 1300);
      const jpg = await p.screenshot({ type: "jpeg", quality: 60 });
      r.bytes = jpg.length;
      const m = await p.evaluate(() => {
        const de = document.documentElement;
        const sx = document.querySelector(".pb-sx");
        return {
          docOver: Math.max(de.scrollWidth, document.body.scrollWidth) - innerWidth,
          rootOver: sx ? sx.scrollWidth - sx.clientWidth : 0,
          stageKids: document.getElementById("stage")?.children.length ?? 0,
          hasHandle: !!window.__pb,
          // visible, drawn-or-text content inside the stage
          content: [...document.querySelectorAll("#stage canvas, #stage svg, #stage img, #stage button, #stage input, #stage h1, #stage h2, #stage h3, #stage p, #stage span, #stage a, #stage div[role]")].filter((el) => {
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            return r.width > 4 && r.height > 4 && cs.visibility !== "hidden" && cs.display !== "none" && +cs.opacity > 0.05 && (el.tagName !== "SPAN" && el.tagName !== "P" || el.textContent.trim());
          }).length,
        };
      });
      if (m.content === 0 && jpg.length < blank + 300) r.notes.push(`near-blank render (${jpg.length} bytes, blank page is ${blank})`);
      if (m.docOver > 1) r.notes.push(`document overflows horizontally by ${m.docOver}px`);
      if (m.rootOver > 1) r.notes.push(`section root overflows horizontally by ${m.rootOver}px`);
      if (!m.stageKids) r.notes.push("stage is empty");
      // lifecycle: update / replay / pause / play / destroy must not throw and must clean up
      if (e.render !== "react" && !m.hasHandle) r.notes.push("missing effect lifecycle handle");
      if (e.render !== "react" && m.hasHandle) {
        const life = await p.evaluate(async () => {
          const h = window.__pb.handle;
          const out = {};
          try {
            h.update({});
            h.replay();
            h.pause();
            h.play();
            await new Promise((r) => setTimeout(r, 120));
            h.destroy();
            await new Promise((r) => setTimeout(r, 50));
            out.styles = document.querySelectorAll("style[data-pb]").length;
            out.stage = document.getElementById("stage").children.length;
            out.canvases = document.querySelectorAll("canvas").length;
          } catch (err) {
            out.err = String(err);
          }
          return out;
        });
        if (life.err) r.notes.push("lifecycle threw: " + life.err);
        if (life.styles) r.notes.push(`${life.styles} injected style tag(s) left after destroy`);
        if (life.stage) r.notes.push(`${life.stage} stage child(ren) left after destroy`);
      }
    }
  } catch (err) {
    r.notes.push("exception: " + err.message);
  }
  if (errs.length) r.notes.push(...errs.slice(0, 3));
  r.ok = r.notes.length === 0;
  await p.close();
  return r;
}
await forEachPreview(list, conc, async (entry) => {
  const r = await one(entry);
  results.push(r);
  if (!r.ok) console.log("FAIL", r.id, r.notes.join(" | "));
  if (results.length % 50 === 0) console.log(`Checked ${results.length}/${list.length} previews`);
});
await b.close();
await s.stop();
const bad = results.filter((r) => !r.ok);
const tag = `${args.all ? "all-" : ""}${mobile ? "mobile" : "desktop"}${reduced ? "-reduced" : ""}${args.group ? "-" + args.group : ""}${args.origin ? "-" + args.origin : ""}`;
fs.mkdirSync("docs/test-results", { recursive: true });
fs.writeFileSync(`docs/test-results/smoke-${tag}.json`, JSON.stringify({ checked: results.length, failed: bad.length, results: results.sort((a, c) => a.id.localeCompare(c.id)) }, null, 1));
console.log(`smoke ${tag}: ${results.length - bad.length}/${results.length} passed`);
process.exit(bad.length ? 1 : 0);
