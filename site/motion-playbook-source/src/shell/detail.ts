/**
 * Split Lightbox Component Inspector: Live Preview / Legacy Stage + Prompt, Code, Docs, Params, Similar.
 * Everything shown here is derived from the registry entry and real effect sources.
 */
import type { Entry, ParamDef } from "../registry";
import { BY_ID, ENTRIES, GROUPS, techKeys } from "../registry";
import { AGENTS, buildPrompt, installLine, type Agent } from "../lib/prompt";
import { allCode, type CodeFile } from "../lib/codegen";
import { highlight } from "../lib/highlight";
import { defaultsOf, getParams } from "../lib/params";
import { mountLegacyStage, T } from "./legacy.js";

const dv = document.getElementById("dv")!;
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const a = document.createElement("textarea");
      a.value = text;
      a.style.cssText = "position:fixed;opacity:0";
      document.body.append(a);
      a.select();
      const ok = document.execCommand("copy");
      a.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export function toast(msg: string) {
  document.querySelectorAll(".toast").forEach((t) => t.remove());
  const t = document.createElement("div");
  t.className = "toast";
  t.setAttribute("role", "status");
  t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.remove(), 1800);
}

type VP = "desktop" | "tablet" | "mobile";
type Tab = "preview" | "prompt" | "code" | "docs";
interface Ctx {
  e: Entry;
  params: ParamDef[];
  defaults: Record<string, unknown>;
  config: Record<string, unknown>;
  agent: Agent;
  withCode: boolean;
  tab: Tab;
  vp: VP;
  variant: string;
  variants: { id: string; label: string }[];
  paused: boolean;
  files: CodeFile[];
  file: number;
  theme: string;
  onClose: () => void;
  onSelect: (id: string) => void;
  ready: boolean;
  off: Array<() => void>;
}
let cur: Ctx | null = null;
let counter = 0;

export function closeDetail() {
  counter++;
  if (!cur) return;
  cur.off.forEach((f) => f());
  cur = null;
  dv.hidden = true;
  dv.replaceChildren();
}

const frameOf = () => dv.querySelector<HTMLIFrameElement>("iframe.pv-iframe");
const send = (m: object) => frameOf()?.contentWindow?.postMessage({ pb: 1, ...m }, location.origin);

function findSimilar(target: Entry): Entry[] {
  const tags = new Set(target.tags);
  return ENTRIES.filter((candidate) => candidate.id !== target.id)
    .map((candidate) => {
      let score = candidate.group === target.group ? 4 : 0;
      for (const tag of candidate.tags) if (tags.has(tag)) score += 2;
      if (candidate.source === target.source) score += 1;
      return { candidate, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.candidate);
}

export async function openDetail(
  e: Entry,
  o: { theme: string; onClose: () => void; onSelect?: (id: string) => void },
) {
  if (cur && cur.e.id === e.id) return;
  closeDetail();
  const seq = counter;
  let params: ParamDef[] = [];
  let paramsUnavailable = false;
  try {
    params = await getParams(e);
  } catch {
    paramsUnavailable = true;
  }
  if (seq !== counter) return;
  const defaults = defaultsOf(params);
  const ctx: Ctx = {
    e,
    params,
    defaults,
    config: { ...defaults },
    agent: "universal",
    withCode: false,
    tab: "preview",
    vp: "desktop",
    variant: "",
    variants: [],
    paused: false,
    files: [],
    file: 0,
    theme: o.theme,
    onClose: o.onClose,
    onSelect: o.onSelect ?? ((id) => { location.hash = `/c/${id}`; }),
    ready: false,
    off: [],
  };
  cur = ctx;
  dv.hidden = false;
  render(ctx);
  if (paramsUnavailable) note(ctx, "Controls could not load. Reload to try again.");
  const onKey = (ev: KeyboardEvent) => ev.key === "Escape" && !document.fullscreenElement && ctx.onClose();
  const onMsg = (m: MessageEvent) => {
    const d = m.data;
    if (!d || d.pb !== 1 || m.origin !== location.origin || m.source !== frameOf()?.contentWindow) return;
    if (d.type === "ready") {
      ctx.ready = true;
      if (d.variants) {
        ctx.variants = d.variants;
        ctx.variant = d.variant;
        syncVariants(ctx);
      }
      if (ctx.paused || ctx.tab !== "preview") send({ type: "pause" });
      note(ctx, "");
    } else if (d.type === "error") note(ctx, "Preview error: " + String(d.message).slice(0, 160));
  };
  const onTheme = (ev: Event) => {
    ctx.theme = (ev as CustomEvent).detail;
    send({ type: "theme", value: ctx.theme });
  };
  addEventListener("keydown", onKey);
  addEventListener("message", onMsg);
  document.addEventListener("pb-theme", onTheme);
  ctx.off.push(
    () => removeEventListener("keydown", onKey),
    () => removeEventListener("message", onMsg),
    () => document.removeEventListener("pb-theme", onTheme),
    () => frameOf()?.remove(),
  );
  dv.querySelector<HTMLElement>(".dv-close")?.focus({ preventScroll: true });
}

function note(c: Ctx, text: string) {
  const n = dv.querySelector<HTMLElement>(".pv-note");
  if (n && cur === c) n.textContent = text || c.e.summary;
}

function previewSrc(c: Ctx) {
  const q = new URLSearchParams({
    id: c.e.previewId ?? c.e.id,
    k: c.e.render === "react" ? "react" : c.e.render,
    theme: c.theme,
  });
  const changed = Object.fromEntries(
    Object.entries(c.config).filter(([k, v]) => v !== c.defaults[k] && v !== ""),
  );
  if (Object.keys(changed).length) q.set("p", JSON.stringify(changed));
  if (c.variant) q.set("variant", c.variant);
  return `preview.html?${q}`;
}

function render(c: Ctx) {
  const e = c.e;
  const classic = e.origin === "legacy";
  const groupName = GROUPS.find((g) => g.id === e.group)?.name ?? e.group;
  const stack = techKeys(e);
  const similar = findSimilar(e);
  const sourceLabel = e.attribution || e.refs[0]?.label || e.license;

  dv.innerHTML = `
  <div class="dv-backdrop" data-act="close" aria-hidden="true"></div>
  <div class="dv-card" role="document" tabindex="0">
    <div class="dv-left-bar">
      <div class="dv-tabs" role="tablist">
        ${(["preview", "prompt", "code", "docs"] as Tab[])
          .map(
            (t) =>
              `<button role="tab" id="t-${t}" aria-selected="${t === c.tab}" aria-controls="p-${t}" data-tab="${t}">${
                t === "preview" ? "Preview" : t === "prompt" ? "Prompt" : t === "code" ? "Code" : "Docs"
              }</button>`,
          )
          .join("")}
      </div>
      <button class="dv-close" type="button" data-act="close" aria-label="Close details">✕</button>
      ${
        classic
          ? `<div class="pv-acts"><button class="sb" data-act="legacy-replay" type="button">↻ Replay</button></div>`
          : `<div class="pv-acts">
              <button class="sb" data-act="replay" type="button">↻ Replay</button>
              <button class="sb" data-act="pause" type="button" aria-pressed="false">❚❚ Pause</button>
              <button class="sb" data-act="fs" type="button">⛶ Full</button>
              <span class="seg" role="group" aria-label="Viewport">
                ${(["desktop", "tablet", "mobile"] as VP[])
                  .map(
                    (v) =>
                      `<button type="button" data-vp="${v}" aria-pressed="${v === c.vp}">${v[0].toUpperCase() + v.slice(1)}</button>`,
                  )
                  .join("")}
              </span>
              <select id="variant" aria-label="Example variant" hidden></select>
            </div>`
      }
    </div>

    <div class="dv-left-body">
      <div class="dv-p on" id="p-preview" role="tabpanel" aria-labelledby="t-preview">${previewPanel(c)}</div>
      <div class="dv-p" id="p-prompt" role="tabpanel" aria-labelledby="t-prompt"></div>
      <div class="dv-p" id="p-code" role="tabpanel" aria-labelledby="t-code"></div>
      <div class="dv-p" id="p-docs" role="tabpanel" aria-labelledby="t-docs">${docsPanel(c)}</div>
    </div>

    <aside class="dv-right" aria-label="Component details">
      <div class="dv-right-head">
        <div class="dv-chips">
          <span class="badge n">${esc(groupName)}</span>
          <span class="badge">${esc(e.difficulty)}</span>
        </div>
      </div>

      <h1 class="dv-title">${esc(e.title)}</h1>
      <p class="dv-summary">${esc(e.summary)}</p>

      <div class="dv-credit">
        <span class="dv-credit-dot" aria-hidden="true"></span>
        <div>
          <strong>${esc(e.source === "dithercn" ? "Dithercn" : e.source === "oversight" ? "Website section" : e.source === "video" ? "Awwwards breakdown" : "Playbook Classic")}</strong>
          <small>${esc(sourceLabel)}</small>
        </div>
      </div>

      <div class="dv-cta-stack">
        <button class="dv-btn-primary" data-act="copy-prompt" type="button">Copy universal prompt →</button>
        <div class="dv-btn-row">
          <button class="dv-btn-sec" data-act="copy-all" type="button">Copy code</button>
          <button class="dv-btn-sec" data-act="dl-zip" type="button">Download .zip</button>
        </div>
      </div>

      <dl class="dv-meta-table">
        <div><dt>Category</dt><dd>${esc(groupName)}</dd></div>
        <div><dt>Trigger</dt><dd>${esc(e.interaction.join(", "))}</dd></div>
        <div><dt>Stack</dt><dd class="dv-meta-tags">${stack.map((t) => `<span class="badge">${esc(t)}</span>`).join("")}</dd></div>
      </dl>

      ${
        c.params.length > 0
          ? `<div class="dv-playground">
              <h4>Playground <button class="lk" data-act="reset" type="button">Reset</button></h4>
              <div id="pg"></div>
            </div>`
          : ""
      }

      <div class="dv-similar">
        <h4>Similar animations</h4>
        <div class="dv-sim-grid">
          ${similar
            .map(
              (sim) => `<button type="button" class="dv-sim-card" data-sim="${esc(sim.id)}">
                <strong>${esc(sim.title)}</strong>
                <span>${esc(techKeys(sim).slice(0, 2).join(" · "))}</span>
              </button>`,
            )
            .join("")}
        </div>
      </div>
    </aside>
  </div>`;

  const card = dv.querySelector<HTMLElement>(".dv-card")!;
  const toolbar = card.querySelector<HTMLElement>(".dv-left-bar")!;
  const toolbarObserver = new ResizeObserver(() => {
    card.style.setProperty("--dv-toolbar-height", `${toolbar.offsetHeight}px`);
  });
  toolbarObserver.observe(toolbar);
  c.off.push(() => toolbarObserver.disconnect());

  const tabs = toolbar.querySelector(".dv-tabs")!;
  tabs.addEventListener("keydown", (ev) => {
    const k = (ev as KeyboardEvent).key;
    if (k !== "ArrowRight" && k !== "ArrowLeft") return;
    const bs = [...tabs.querySelectorAll<HTMLButtonElement>("button")];
    const i = bs.findIndex((b) => b.getAttribute("aria-selected") === "true");
    ev.preventDefault();
    const next = bs[(i + (k === "ArrowRight" ? 1 : bs.length - 1)) % bs.length];
    next.click();
    next.focus({ preventScroll: true });
  });

  wire(c);
  mountPreview(c);
  syncParams(c);
}

/* ---------- preview ---------- */
function previewPanel(c: Ctx): string {
  const e = c.e;
  if (e.origin === "legacy") {
    const legacy = T[e.legacyIndex ?? -1];
    const flags = legacy?.[4] ?? "";
    const scrollBar = flags.includes("s")
      ? `<div class="dv-legacy-scrub"><label for="legacy-scrub">Scroll progress</label><input id="legacy-scrub" type="range" min="0" max="1" step="0.01" value="0.5"></div>`
      : "";
    return `<div class="pv-wrap-single">
      <div class="pv-stage dv-legacy-stage-wrap">
        <div class="st dv-legacy-stage" id="dv-legacy-stage"></div>
      </div>
      ${scrollBar}
      <div class="pv-note">${esc(e.summary)}</div>
    </div>`;
  }
  return `<div class="pv-wrap-single">
    <div class="pv-stage">
      <div class="pv-frame" data-vp="${c.vp}">
        <iframe class="pv-iframe" data-pb="${esc(e.id)}" title="${esc(e.title)} live preview" sandbox="allow-scripts allow-same-origin" allow="fullscreen"></iframe>
      </div>
    </div>
    <div class="pv-note">${esc(e.summary)}</div>
    ${e.interaction.includes("scroll") ? '<p class="pv-scroll-hint">Scroll inside the preview to interact.</p>' : ""}
  </div>`;
}

function mountPreview(c: Ctx) {
  if (c.e.origin === "legacy" && typeof c.e.legacyIndex === "number") {
    const stage = dv.querySelector<HTMLElement>("#dv-legacy-stage");
    if (!stage) return;
    const stop = mountLegacyStage(stage, c.e.legacyIndex, { modal: true });
    c.off.push(stop);
    const scrub = dv.querySelector<HTMLInputElement>("#legacy-scrub");
    if (scrub) {
      const applyScrub = () => {
        const val = +scrub.value;
        stage.style.setProperty("--p", val.toFixed(3));
        stage.querySelectorAll<HTMLElement>(".w").forEach((w, i, arr) => {
          w.style.opacity = i / arr.length < val * 1.05 - 0.05 ? "1" : ".2";
        });
      };
      scrub.addEventListener("input", applyScrub);
      c.off.push(() => scrub.removeEventListener("input", applyScrub));
    }
    return;
  }
  const f = frameOf();
  if (f) f.src = previewSrc(c);
}

function syncVariants(c: Ctx) {
  const sel = dv.querySelector<HTMLSelectElement>("#variant");
  if (!sel) return;
  sel.hidden = c.variants.length < 2;
  sel.innerHTML = c.variants.map((v) => `<option value="${esc(v.id)}">${esc(v.label)}</option>`).join("");
  sel.value = c.variant;
}

function control(p: ParamDef, v: unknown): string {
  const id = `pm-${p.key}`;
  const head = (out: string) => `<label for="${id}"><span>${esc(p.label)}</span>${out}</label>`;
  switch (p.type) {
    case "range":
      return `<div class="pm">${head(`<output id="o-${id}">${v}</output>`)}<input id="${id}" data-k="${p.key}" type="range" min="${p.min}" max="${p.max}" step="${p.step}" value="${v}"></div>`;
    case "select":
      return `<div class="pm">${head("")}<select id="${id}" data-k="${p.key}">${p.options.map((o) => `<option${o === v ? " selected" : ""}>${esc(o)}</option>`).join("")}</select></div>`;
    case "bool":
      return `<div class="pm"><div class="row2"><input id="${id}" data-k="${p.key}" type="checkbox"${v ? " checked" : ""}><label for="${id}" style="flex:1">${esc(p.label)}</label></div></div>`;
    case "color": {
      const hex = typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : "#888888";
      return `<div class="pm">${head(`<output id="o-${id}">${v || "default"}</output>`)}<div class="row2"><input id="${id}" data-k="${p.key}" type="color" value="${hex}"><button class="lk" data-unset="${p.key}" type="button">default</button></div></div>`;
    }
    default:
      return `<div class="pm">${head("")}<input id="${id}" data-k="${p.key}" type="text" value="${esc(String(v ?? ""))}"></div>`;
  }
}

function syncParams(c: Ctx) {
  const pg = dv.querySelector("#pg");
  if (!pg) return;
  pg.innerHTML = c.params.map((p) => control(p, c.config[p.key])).join("");
}

function setParam(c: Ctx, key: string, value: unknown) {
  c.config = { ...c.config, [key]: value };
  send({ type: "update", params: { [key]: value } });
  c.files = [];
  if (c.tab === "prompt") renderPrompt(c);
  if (c.tab === "code") void renderCode(c);
}

/* ---------- prompt ---------- */
function promptText(c: Ctx): string {
  return buildPrompt({
    entry: c.e,
    agent: c.agent,
    params: c.params,
    config:
      c.e.origin === "dither"
        ? Object.fromEntries(Object.entries(c.config).filter(([k, v]) => v !== "" && v !== c.defaults[k]))
        : c.config,
    code: c.files.map((f) => `// ${f.path}\n${f.content}`).join("\n\n"),
    includeCode: c.withCode && c.files.length > 0,
  });
}

function renderPrompt(c: Ctx) {
  const el = dv.querySelector<HTMLElement>("#p-prompt")!;
  const text = promptText(c);
  el.innerHTML = `<div class="pane"><div class="tl-row"><span class="seg" role="group" aria-label="Target agent">${AGENTS.map((a) => `<button type="button" data-agent="${a.id}" aria-pressed="${a.id === c.agent}">${a.label}</button>`).join("")}</span>
    <label><input type="checkbox" id="wc"${c.withCode ? " checked" : ""}> Include code</label>
    <button class="sb" data-act="copy-prompt" type="button" style="margin-left:auto">Copy prompt</button><button class="sb" data-act="dl-prompt" type="button">Download .md</button></div>
    <p class="pg-empty" style="margin:0 0 10px">Self-contained prompt reflecting any active Playground parameters.</p>
    <div class="codebox"><pre class="wrap" id="ptxt"></pre></div></div>`;
  el.querySelector("#ptxt")!.textContent = text;
}

/* ---------- code ---------- */
async function ensureFiles(c: Ctx) {
  if (!c.files.length) {
    const variant = c.variant;
    const config = c.config;
    try {
      const { loadBundle } = await import("../lib/sources");
      const files = await loadBundle(c.e, c.params, config, variant);
      if (cur === c && c.variant === variant && c.config === config && !c.files.length) c.files = files;
    } catch {
      if (cur === c) toast("Source files could not load. Try again.");
    }
  }
  return c.files;
}

async function renderCode(c: Ctx) {
  const el = dv.querySelector<HTMLElement>("#p-code")!;
  const files = await ensureFiles(c);
  if (cur !== c) return;
  if (!files.length) {
    el.innerHTML = `<div class="pane"><p>No source files are available for this component.</p></div>`;
    return;
  }
  c.file = Math.min(c.file, files.length - 1);
  const f = files[c.file];
  const order: Array<CodeFile["group"]> = ["main", "example", "helper", "engine"];
  const tabs = order
    .map((g) => {
      const items = files.map((x, i) => [x, i] as const).filter(([x]) => x.group === g);
      return items.length
        ? `${g !== "main" && g ? `<span class="grp">${g}</span>` : ""}${items
            .map(([x, i]) => `<button type="button" role="tab" data-file="${i}" aria-selected="${i === c.file}">${esc(x.path)}</button>`)
            .join("")}`
        : "";
    })
    .join("");
  el.innerHTML = `<div class="pane"><div class="inst"><span style="color:var(--mu)">Install</span><code>${esc(installLine(c.e))}</code><button class="sb" data-act="copy-install" type="button">Copy</button></div>
    <div class="tl-row"><button class="sb" data-act="copy-file" type="button">Copy file</button><button class="sb" data-act="copy-all" type="button">Copy all files</button><button class="sb" data-act="dl-zip" type="button">⬇ Bundle (.zip)</button><span class="pg-empty">${files.length} file${files.length > 1 ? "s" : ""}</span></div>
    <div class="ftabs" role="tablist">${tabs}</div>
    <div class="codebox"><pre><code>${highlight(f.content, f.lang)}</code></pre></div></div>`;
}

/* ---------- docs ---------- */
function docsPanel(c: Ctx): string {
  const e = c.e;
  const d = e.docs;
  const para = (s: string) => `<p>${esc(s)}</p>`;
  const paramRows = c.params
    .map(
      (p) =>
        `<tr><td><code>${esc(p.key)}</code></td><td>${esc(p.label)}</td><td>${
          p.type === "range" ? `${p.min} – ${p.max}` : p.type === "select" ? esc(p.options.join(", ")) : p.type
        }</td><td><code>${esc(JSON.stringify(p.default))}</code></td></tr>`,
    )
    .join("");
  return `<div class="pane doc"><h3>How it works</h3>${para(d.how)}<h3>Use cases</h3>${para(d.use)}
    <h3>Libraries &amp; technique</h3><ul><li>${esc(e.tech.join(", "))}</li><li>Install: <code>${esc(installLine(e))}</code></li><li>Difficulty: ${e.difficulty}. Interaction: ${e.interaction.join(", ")}.</li></ul>
    ${d.perf ? `<h3>Performance</h3>${para(d.perf)}` : ""}${d.a11y ? `<h3>Accessibility</h3>${para(d.a11y)}` : ""}
    ${paramRows ? `<h3>Options</h3><table><thead><tr><th>Option</th><th>Meaning</th><th>Range</th><th>Default</th></tr></thead><tbody>${paramRows}</tbody></table>` : ""}
    <h3>Acceptance criteria</h3><ul>${e.spec.acceptance.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>
    <h3>Source classifications covered</h3><ul>${e.refs.map((r) => `<li>${esc(r.label)}</li>`).join("")}</ul>
    <h3>License &amp; attribution</h3>${para(e.license)}${e.attribution ? para(e.attribution) : ""}</div>`;
}

/* ---------- wiring ---------- */
function setTab(c: Ctx, t: Tab) {
  if (c.tab !== t) dv.querySelector<HTMLElement>(".dv-card")!.scrollTop = 0;
  c.tab = t;
  dv.querySelectorAll<HTMLButtonElement>(".dv-tabs button").forEach((b) =>
    b.setAttribute("aria-selected", String(b.dataset.tab === t)),
  );
  dv.querySelectorAll(".dv-p").forEach((p) => p.classList.toggle("on", p.id === `p-${t}`));
  send({ type: c.paused || t !== "preview" ? "pause" : "play" });
  if (t === "prompt") renderPrompt(c);
  if (t === "code") void renderCode(c);
}

function download(name: string, data: BlobPart, type: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name;
  document.body.append(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
}

function wire(c: Ctx) {
  dv.onclick = async (ev) => {
    if (cur !== c) return;
    const t = ev.target as HTMLElement;
    const sim = t.closest<HTMLElement>("[data-sim]");
    if (sim?.dataset.sim) {
      c.onSelect(sim.dataset.sim);
      return;
    }
    const tab = t.closest<HTMLElement>("[data-tab]");
    if (tab) return setTab(c, tab.dataset.tab as Tab);
    const vp = t.closest<HTMLElement>("[data-vp]");
    if (vp && vp.tagName === "BUTTON") {
      c.vp = vp.dataset.vp as VP;
      dv.querySelector<HTMLElement>(".pv-frame")!.dataset.vp = c.vp;
      dv.querySelectorAll<HTMLElement>(".seg [data-vp]").forEach((b) => b.setAttribute("aria-pressed", String(b === vp)));
      return;
    }
    const ag = t.closest<HTMLElement>("[data-agent]");
    if (ag) {
      c.agent = ag.dataset.agent as Agent;
      return renderPrompt(c);
    }
    const fl = t.closest<HTMLElement>("[data-file]");
    if (fl) {
      c.file = +fl.dataset.file!;
      return void renderCode(c);
    }
    const un = t.closest<HTMLElement>("[data-unset]");
    if (un) {
      setParam(c, un.dataset.unset!, "");
      return syncParams(c);
    }
    const b = t.closest<HTMLElement>("[data-act]");
    if (!b) return;
    const a = b.dataset.act;
    const flash = (ok: boolean, msg: string) => toast(ok ? msg : "Copy failed: select the text and copy manually");
    switch (a) {
      case "close":
        return c.onClose();
      case "legacy-replay": {
        const stage = dv.querySelector<HTMLElement>("#dv-legacy-stage");
        if (stage && typeof c.e.legacyIndex === "number") {
          mountLegacyStage(stage, c.e.legacyIndex, { modal: true });
        }
        return;
      }
      case "replay":
        return send({ type: "replay" });
      case "pause":
        c.paused = !c.paused;
        send({ type: c.paused ? "pause" : "play" });
        b.setAttribute("aria-pressed", String(c.paused));
        b.textContent = c.paused ? "▶ Play" : "❚❚ Pause";
        return;
      case "reset":
        c.config = { ...c.defaults };
        c.files = [];
        send({ type: "remount", params: {} });
        syncParams(c);
        if (c.tab !== "preview") setTab(c, c.tab);
        return;
      case "fs": {
        const el = dv.querySelector<HTMLElement>(".pv-frame");
        return void el?.requestFullscreen?.().catch(() => toast("Fullscreen is not available here"));
      }
      case "copy-prompt":
        if (c.withCode) await ensureFiles(c);
        return flash(await copyText(promptText(c)), "Prompt copied");
      case "dl-prompt":
        return download(`${c.e.id}-${c.agent}-prompt.md`, promptText(c), "text/markdown");
      case "copy-install":
        return flash(await copyText(installLine(c.e)), "Install command copied");
      case "copy-file":
        return flash(await copyText(c.files[c.file]?.content ?? ""), `Copied ${c.files[c.file]?.path}`);
      case "copy-all": {
        const files = await ensureFiles(c);
        return flash(files.length ? await copyText(allCode(files)) : false, `Copied ${files.length} files`);
      }
      case "dl-zip": {
        const files = await ensureFiles(c);
        const { zipSync, strToU8 } = await import("fflate");
        if (!files.length || cur !== c) return;
        const tree: Record<string, Uint8Array> = {};
        for (const f of files) tree[`${c.e.id}/${f.path}`] = strToU8(f.content);
        tree[`${c.e.id}/package.json`] = strToU8(
          JSON.stringify({ name: c.e.id, private: true, type: "module", dependencies: c.e.deps }, null, 2),
        );
        return download(`${c.e.id}.zip`, zipSync(tree) as BlobPart, "application/zip");
      }
    }
  };
  dv.oninput = (ev) => {
    const t = ev.target as HTMLInputElement | HTMLSelectElement;
    if (t.id === "wc") {
      c.withCode = (t as HTMLInputElement).checked;
      return c.withCode
        ? void ensureFiles(c).then(() => {
            if (cur === c) renderPrompt(c);
          })
        : renderPrompt(c);
    }
    if (t.id === "variant") {
      c.variant = t.value;
      c.files = [];
      const f = frameOf();
      if (f) send({ type: "variant", value: c.variant });
      return;
    }
    const k = (t as HTMLElement).dataset.k;
    if (!k) return;
    const p = c.params.find((x) => x.key === k)!;
    const v = p.type === "range" ? +t.value : p.type === "bool" ? (t as HTMLInputElement).checked : t.value;
    const out = dv.querySelector(`#o-pm-${k}`);
    if (out) out.textContent = String(v);
    setParam(c, k, v);
  };
}

export { BY_ID };
