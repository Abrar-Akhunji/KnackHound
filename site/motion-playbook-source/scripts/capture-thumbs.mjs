#!/usr/bin/env node
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "../node_modules/playwright-core/index.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const siteDir = path.resolve(__dirname, "../..");
const repoRoot = path.resolve(siteDir, "..");
const publicDir = path.join(siteDir, "public");
const outDir = path.join(publicDir, "motion-thumbs");
const catalog = JSON.parse(fs.readFileSync(path.join(repoRoot, "catalog/motion-playbook.json"), "utf8"));
const targets = catalog.entries.filter((e) => e.origin !== "legacy");

fs.mkdirSync(outDir, { recursive: true });

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url || "/", "http://127.0.0.1");
  let rel = decodeURIComponent(url.pathname);
  if (rel.endsWith("/")) rel += "index.html";
  const filePath = path.resolve(publicDir, "." + rel);
  if (!filePath.startsWith(publicDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const port = server.address().port;
const origin = `http://127.0.0.1:${port}`;
const chromePath = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const browser = await chromium.launch({
  executablePath: chromePath,
  args: ["--enable-webgl", "--ignore-gpu-blocklist"],
});

const CONCURRENCY = 4;
let nextIndex = 0;
let okCount = 0;
const failures = [];

async function worker(workerId) {
  const ctx = await browser.newContext({ viewport: { width: 560, height: 420 }, deviceScaleFactor: 1 });
  await ctx.route("https://fonts.googleapis.com/**", (r) => r.fulfill({ contentType: "text/css", body: "" }));
  const page = await ctx.newPage();

  while (nextIndex < targets.length) {
    const idx = nextIndex++;
    const entry = targets[idx];
    const kind = entry.render === "react" ? "react" : entry.render;
    const previewId = entry.render === "react" ? entry.id.replace(/^dc-/, "") : entry.id;
    const dest = path.join(outDir, `${entry.id}.jpg`);

    try {
      const q = new URLSearchParams({ id: previewId, k: kind, theme: "light" });
      await page.goto(`${origin}/motion-playbook/preview.html?${q}`, { waitUntil: "domcontentloaded", timeout: 15000 });
      await page.waitForFunction(() => {
        const st = document.getElementById("stage");
        return Boolean(st && st.children.length > 0);
      }, { timeout: 6000 }).catch(() => {});

      if (kind === "scroll") {
        await page.evaluate(() => window.scrollTo(0, 180)).catch(() => {});
      }
      // Let WebGL, particles, shaders, or kinetic type advance cleanly into mid-animation frame.
      await page.waitForTimeout(kind === "webgl" || kind === "react" ? 850 : 650);
      await page.screenshot({ path: dest, type: "jpeg", quality: 86 });
      okCount++;
    } catch (err) {
      failures.push({ id: entry.id, workerId, message: err instanceof Error ? err.message : String(err) });
    }
  }
  await ctx.close();
}

try {
  await Promise.all(Array.from({ length: CONCURRENCY }, (_, i) => worker(i)));
  console.log(`Captured ${okCount}/${targets.length} thumbnails into ${outDir}`);
  if (failures.length) {
    console.error("Thumbnail capture failures:", failures);
    process.exitCode = 1;
  }
} finally {
  await browser.close();
  server.close();
}
