import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

export const CHROME = process.env.CHROME_PATH || "/usr/bin/google-chrome";
export const ARGS = ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];

/** Serve a build with `vite preview` and return { url, stop }. */
export async function serve(port = 4173) {
  const args = ["vite", "preview", "--port", String(port), "--strictPort", "--bypass-lock", "--host", "127.0.0.1"];
  if (process.env.PLAYBOOK_DIST) args.push("--outDir", process.env.PLAYBOOK_DIST);
  const p = spawn("npx", args, { stdio: "ignore", detached: true });
  const url = `http://127.0.0.1:${port}/`;
  const stop = () => { try { process.kill(-p.pid); } catch { /* already stopped */ } };
  for (let i = 0; i < 60; i++) {
    if (p.exitCode !== null) break;
    try {
      if ((await fetch(url)).ok) return { url, stop };
    } catch { /* not up yet */ }
    await sleep(250);
  }
  stop();
  throw new Error(`Vite preview did not start at ${url}`);
}

export const launch = () => chromium.launch({ executablePath: CHROME, args: ARGS });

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
