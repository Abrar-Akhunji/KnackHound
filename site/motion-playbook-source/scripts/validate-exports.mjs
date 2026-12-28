// Validates the "Copy Code" bundles in a clean project that has nothing from this repo.
//  1. downloads every effect's .zip through the real UI (Code tab -> Download bundle)
//  2. creates a fresh temp project (React + Vite + TypeScript strict, plus three / gsap only)
//  3. unzips each bundle next to the others, then runs tsc --noEmit and vite build
//  4. serves the build, mounts every bundle's usage.tsx in headless Chrome, checks it draws, raises no errors,
//     and leaves no styles or DOM behind after the React tree is unmounted
// Needs a built dist/ and docs/registry.json. Usage: node scripts/validate-exports.mjs [--limit=N] [--keep]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { preview } from "vite";
import { unzipSync } from "fflate";
import { forEachPreview, launch, serve, watch } from "../e2e/lib.mjs";

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v = "1"] = a.replace(/^--/, "").split("="); return [k, v]; }));
const reg = JSON.parse(fs.readFileSync("docs/registry.json", "utf8"));
let list = reg.filter((e) => e.origin === "effect");
if (args.limit) list = list.slice(0, +args.limit);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pb-exports-"));
console.log("clean project:", dir);
const report = { project: dir, effects: list.length, downloaded: 0, tsc: null, build: null, runtime: [] };

/* 1. download bundles through the UI */
const s = await serve(4184);
const b = await launch();
const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 800 } });
await ctx.route("https://fonts.googleapis.com/**", (route) => route.fulfill({ contentType: "text/css", body: "" }));
const bundles = new Map();
await forEachPreview(list, 3, async (e) => {
  const d = await ctx.newPage();
  try {
    await d.goto(`${s.url}#/c/${e.id}`, { waitUntil: "domcontentloaded" });
    await d.waitForSelector(".dv:not([hidden])", { timeout: 15000 });
    await d.click("#t-code");
    await d.waitForSelector("#p-code .ftabs button", { timeout: 20000 });
    const [dn] = await Promise.all([d.waitForEvent("download", { timeout: 20000 }), d.click('#p-code [data-act="dl-zip"]')]);
    bundles.set(e.id, unzipSync(new Uint8Array(fs.readFileSync(await dn.path()))));
  } catch (err) {
    console.log("FAIL download", e.id, err.message);
  }
  await d.close();
});
await b.close();
await s.stop();
report.downloaded = bundles.size;

/* 2. clean project */
const deps = {};
for (const files of bundles.values()) {
  const pk = Object.entries(files).find(([n]) => n.endsWith("package.json"));
  if (pk) Object.assign(deps, JSON.parse(Buffer.from(pk[1]).toString()).dependencies ?? {});
}
const w = (f, c) => {
  fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
  fs.writeFileSync(path.join(dir, f), c);
};
w("package.json", JSON.stringify({
  name: "export-check", private: true, type: "module",
  dependencies: { react: "^19.3.1", "react-dom": "^19.3.1", ...deps },
  devDependencies: { vite: "^8.4.0", typescript: "^6.0.3", "@types/react": "^19.3.3", "@types/react-dom": "^19.3.0", "@types/three": "^0.187.0" },
}, null, 2));
w("tsconfig.json", JSON.stringify({
  compilerOptions: { target: "ES2023", lib: ["ES2023", "DOM", "DOM.Iterable"], module: "ESNext", moduleResolution: "bundler", jsx: "react-jsx", strict: true, noUnusedLocals: true, noUnusedParameters: true, skipLibCheck: true, noEmit: true, types: ["vite/client"] },
  include: ["src"],
}, null, 2));
w("index.html", '<!doctype html><html><head><link rel="icon" href="data:,"></head><body style="margin:0"><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>');
w("src/main.tsx", `import { createRoot } from "react-dom/client";
import { lazy, Suspense, type ReactElement } from "react";
const demos = import.meta.glob("./effects/*/usage.tsx");
const id = new URLSearchParams(location.search).get("id") ?? "";
const Demo = lazy(demos[\`./effects/\${id}/usage.tsx\`] as () => Promise<{ default: () => ReactElement }>);
const root = createRoot(document.getElementById("root")!);
root.render(<Suspense fallback={null}><Demo /></Suspense>);
(window as unknown as { __unmount: () => void }).__unmount = () => root.unmount();
`);
for (const files of bundles.values()) for (const [n, data] of Object.entries(files)) if (!n.endsWith("/") && !n.endsWith("package.json")) w(`src/effects/${n}`, Buffer.from(data));
console.log("installing dependencies:", Object.keys(deps).join(", ") || "(none besides react)");
// Vite preview sets NODE_ENV=production. The export check needs its own build tools.
execFileSync("npm", ["install", "--include=dev", "--ignore-scripts", "--no-audit", "--no-fund", "--loglevel=error"], { cwd: dir, stdio: "inherit" });

/* 3. tsc + vite build */
const run = (tool, args) => {
  try {
    // Resolve only the tools installed by the clean project, without npx fallbacks.
    const bin = path.join(dir, "node_modules", tool);
    execFileSync(process.execPath, [bin, ...args], { cwd: dir, stdio: "pipe", encoding: "utf8" });
    return { ok: true };
  } catch (e) {
    return { ok: false, out: String(e.stdout || "") + String(e.stderr || "") };
  }
};
report.tsc = run("typescript/bin/tsc", ["--noEmit"]);
console.log("tsc --noEmit:", report.tsc.ok ? "clean" : "ERRORS\n" + report.tsc.out.slice(0, 3000));
report.build = run("vite/bin/vite.js", ["build"]);
console.log("vite build:", report.build.ok ? "ok" : "FAILED\n" + report.build.out.slice(0, 3000));

/* 4. run every bundle from the clean build */
if (report.build.ok) {
  const srv = await preview({ root: dir, configFile: false, preview: { host: "127.0.0.1", port: 4185, strictPort: true } });
  const base = "http://127.0.0.1:4185/";
  const b2 = await launch();
  const c2 = await b2.newContext({ viewport: { width: 900, height: 600 } });
  await forEachPreview(list, 3, async (e) => {
    if (!bundles.has(e.id)) return;
    const p = await c2.newPage();
    const errs = watch(p);
    const r = { id: e.id, notes: [] };
    try {
      await p.goto(`${base}?id=${e.id}`);
      await p.locator(e.render === "webgl" ? "#root canvas" : "#root > *").first().waitFor({
        state: "attached", timeout: e.render === "webgl" ? 90000 : 30000,
      });
      await p.waitForTimeout(e.render === "webgl" ? 2200 : 1300);
      const m = await p.evaluate(() => {
        const drawn = (el) => {
          const r = el.getBoundingClientRect();
          if (r.width <= 4 || r.height <= 4) return false;
          if (/^(CANVAS|SVG|IMG|VIDEO)$/i.test(el.tagName)) return true;
          return [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        };
        const vis = [...document.querySelectorAll("#root *")].filter(drawn).length;
        return { vis, styles: document.querySelectorAll("style[data-pb]").length };
      });
      if (!m.vis) r.notes.push("nothing visible");
      await p.evaluate(() => window.__unmount());
      await p.waitForTimeout(150);
      const after = await p.evaluate(() => ({ styles: document.querySelectorAll("style[data-pb]").length, kids: document.getElementById("root").children.length, canvases: document.querySelectorAll("canvas").length }));
      if (after.styles) r.notes.push(`${after.styles} style tag(s) left after unmount`);
      if (after.kids || after.canvases) r.notes.push(`DOM left after unmount (${after.kids} children, ${after.canvases} canvases)`);
    } catch (err) {
      r.notes.push("exception: " + err.message);
    }
    if (errs.length) r.notes.push(...errs.slice(0, 2));
    r.ok = !r.notes.length;
    if (!r.ok) console.log("FAIL run", r.id, r.notes.join(" | "));
    report.runtime.push(r);
    await p.close();
  });
  await b2.close();
  await srv.close();
}

const rtBad = report.runtime.filter((r) => !r.ok).length;
const pass = report.downloaded === list.length && report.tsc.ok && report.build.ok && report.runtime.length === list.length && !rtBad;
fs.mkdirSync("docs/test-results", { recursive: true });
fs.writeFileSync("docs/test-results/validate-exports.json", JSON.stringify({ ...report, tsc: report.tsc.ok ? "clean" : report.tsc.out, build: report.build.ok ? "ok" : report.build.out, runtimeFailed: rtBad, pass }, null, 1));
console.log(`exports: ${report.downloaded}/${list.length} downloaded · tsc ${report.tsc.ok ? "clean" : "FAILED"} · build ${report.build.ok ? "ok" : "FAILED"} · runtime ${report.runtime.length - rtBad}/${report.runtime.length} ok`);
if (!args.keep) console.log("(temp project left at", dir, "- it is under the OS temp folder)");
process.exit(pass ? 0 : 1);
