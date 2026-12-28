import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";
import { preview } from "vite";

export const CHROME = process.env.CHROME_PATH || (process.platform === "darwin"
  ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
  : "/usr/bin/google-chrome");
export const ARGS = ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];

/** Serve a build with `vite preview` and return { url, stop }. */
export async function serve(port = 4173) {
  // Keep the preview in-process so a failed assertion cannot orphan a server.
  const server = await preview({
    build: { outDir: process.env.PLAYBOOK_DIST || "dist" },
    preview: { port, strictPort: true, host: "127.0.0.1" },
    plugins: [{
      name: "playbook-site-thumbnails",
      configurePreviewServer(server) {
        // Next serves this sibling asset directory at the site root.
        server.middlewares.use("/motion-thumbs", async (req, res) => {
          if (!/^\/[\w-]+\.jpg$/.test(req.url ?? "")) return res.writeHead(404).end();
          try {
            const image = await readFile(new URL("../../public/motion-thumbs" + req.url, import.meta.url));
            res.writeHead(200, { "Content-Type": "image/jpeg" }).end(image);
          } catch (error) {
            res.writeHead(error.code === "ENOENT" ? 404 : 500).end();
          }
        });
      },
    }],
  });
  return { url: `http://127.0.0.1:${port}/`, stop: () => server.close() };
}

export const launch = () => chromium.launch({ executablePath: CHROME, args: ARGS });

// SwiftShader shares a software GPU across tabs. Run WebGL previews one at
// a time, then use the requested worker count for the remaining entries.
export async function forEachPreview(entries, concurrency, check) {
  for (const entry of entries) {
    if (entry.render === "webgl") await check(entry);
  }
  const remaining = entries.filter((entry) => entry.render !== "webgl");
  let next = 0;
  async function worker() {
    while (next < remaining.length) await check(remaining[next++]);
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, remaining.length) }, worker));
}

/** Collect console errors / page errors / failed requests for a page. */
export function watch(page) {
  const errs = [];
  page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errs.push("console: " + m.text());
  });
  page.on("requestfailed", (r) => {
    const u = r.url();
    // aborted requests happen when a lazily loaded preview iframe is removed mid-load; they are not failures
    if (/ERR_ABORTED/.test(r.failure()?.errorText ?? "")) return;
    if (!/fonts\.(googleapis|gstatic)\.com/.test(u)) errs.push("requestfailed: " + u + " " + (r.failure()?.errorText ?? ""));
  });
  return errs;
}
