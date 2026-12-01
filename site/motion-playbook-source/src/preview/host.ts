/**
 * Isolated preview host. Runs inside an iframe so every effect gets its own document, scroll container,
 * canvas / WebGL context and cleanup boundary. The shell talks to it with postMessage.
 *
 *   parent -> host: { pb:1, type: update | replay | pause | play | theme | remount | variant }
 *   host -> parent: { pb:1, id, type: ready | error }
 */
import type { Handle, ParamDef } from "../effects/_lib/runtime";

interface EffectModule {
  mount(el: HTMLElement, options?: Record<string, unknown>): Handle<Record<string, unknown>>;
  params: ParamDef[];
  defaults: Record<string, unknown>;
}

const loaders = import.meta.glob<EffectModule>("../effects/{video,sections}/*.ts");
const q = new URLSearchParams(location.search);
const id = q.get("id") ?? "";
const kind = q.get("k") ?? "dom";
const root = document.documentElement;
const stage = document.getElementById("stage")!;
const post = (m: object) => {
  if (parent !== window) parent.postMessage({ pb: 1, id, ...m }, location.origin);
};

function setTheme(t: string) {
  const dark = t === "dark" || (t !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
  root.dataset.theme = dark ? "dark" : "light";
  root.classList.toggle("dark", dark);
}
setTheme(q.get("theme") ?? "system");
if (kind === "scroll") document.body.classList.add("scroll");

addEventListener("error", (e) => post({ type: "error", message: e.message }));
addEventListener("unhandledrejection", (e) => post({ type: "error", message: String(e.reason) }));

async function boot() {
  if (kind === "react") {
    const m = await import("./dither-host");
    m.start(stage, id, q, post, setTheme);
    return;
  }
  const entry = Object.entries(loaders).find(([p]) => p.endsWith(`/${id}.ts`));
  if (!entry) throw new Error(`Unknown effect: ${id}`);
  const mod = await entry[1]();
  let params: Record<string, unknown> = JSON.parse(q.get("p") || "{}");
  let handle = mod.mount(stage, params);
  let paused = false;
  addEventListener("pagehide", (event) => {
    if (!(event as PageTransitionEvent).persisted) handle.destroy();
  });
  (window as unknown as { __pb: object }).__pb = { get handle() { return handle; } };
  post({ type: "ready", params: mod.params, defaults: mod.defaults });
  addEventListener("message", (e) => {
    const d = e.data;
    if (!d || d.pb !== 1 || e.source !== parent || e.origin !== location.origin) return;
    switch (d.type) {
      case "update":
        params = { ...params, ...d.params };
        handle.update(d.params);
        break;
      case "replay":
        handle.replay();
        break;
      case "pause":
        paused = true;
        handle.pause();
        break;
      case "play":
        paused = false;
        handle.play();
        break;
      case "theme":
        setTheme(d.value);
        break;
      case "remount":
        handle.destroy();
        stage.replaceChildren();
        if (d.params) params = d.params;
        handle = mod.mount(stage, params);
        if (paused) handle.pause();
        break;
    }
  });
}

boot().catch((err: Error) => {
  stage.innerHTML = '<div style="display:grid;place-items:center;height:100%;padding:24px;text-align:center;opacity:.7"></div>';
  stage.firstElementChild!.textContent = "Preview failed: " + err.message;
  post({ type: "error", message: err.message });
});
