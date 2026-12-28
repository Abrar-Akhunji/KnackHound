import "./legacy.css";
import "./platform.css";
import { legacyBuild, legacyInit, T, R } from "./legacy.js";
import { ENTRIES, BY_ID, GROUPS, TECH_KEYS, matches, techKeys, type Entry, type Filters } from "../registry";
import { buildPrompt } from "../lib/prompt";
import { getParams, defaultsOf } from "../lib/params";
import { closeDetail, openDetail, copyText } from "./detail";

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const root = document.documentElement;
const pad = (n: number) => String(n).padStart(2, "0");

/* ---------- theme ---------- */
type Theme = "light" | "dark";
const THEMES: Theme[] = ["light", "dark"];
// Motion Playbook always opens in light mode by default unless toggled inside the current session.
let theme: Theme = "light";
try {
  const t = sessionStorage.getItem("pb-session-theme");
  if (t === "light" || t === "dark") theme = t;
} catch { /* storage may be unavailable */ }
function applyTheme() {
  root.dataset.theme = theme;
  $("#theme").textContent = theme === "dark" ? "☾" : "☀";
  $("#theme").setAttribute("aria-label", `Theme: ${theme}. Switch theme`);
  document.querySelectorAll<HTMLIFrameElement>("iframe[data-pb]").forEach((f) =>
    f.contentWindow?.postMessage({ pb: 1, type: "theme", value: theme }, location.origin),
  );
  document.dispatchEvent(new CustomEvent("pb-theme", { detail: theme }));
}
$("#theme").addEventListener("click", () => {
  theme = THEMES[(THEMES.indexOf(theme) + 1) % 2];
  try {
    sessionStorage.setItem("pb-session-theme", theme);
  } catch {
    /* ignore */
  }
  applyTheme();
});
applyTheme();

/* ---------- return to KnackHound ---------- */
const backLink = document.getElementById("kh-back") as HTMLAnchorElement | null;
function safeReturnHref(candidate: string | null | undefined) {
  if (!candidate) return undefined;
  try {
    const dest = new URL(candidate, location.origin);
    if (dest.origin === location.origin && !dest.pathname.startsWith("//") && dest.pathname !== "/playbook") {
      return dest.pathname + dest.search + dest.hash;
    }
  } catch { /* ignore invalid URLs */ }
  return undefined;
}
function syncBackHref(preferred?: string | null) {
  if (!backLink) return;
  let stored: string | null = null;
  let parentReferrer: string | null = null;
  try {
    stored = sessionStorage.getItem("knackhound:motion-playbook:return");
    if (window.parent !== window) parentReferrer = window.parent.document.referrer;
  } catch { /* cross-origin fallback */ }
  const target = safeReturnHref(preferred) ?? safeReturnHref(parentReferrer) ?? safeReturnHref(stored) ?? "/";
  backLink.setAttribute("href", target);
}
syncBackHref();
let returnAckReceived = false;
addEventListener("message", (event) => {
  if (event.origin !== location.origin) return;
  const data = event.data as { pb?: number; type?: string; value?: string } | null;
  if (data?.pb !== 1) return;
  if (data.type === "knackhound:returnPath") {
    syncBackHref(data.value);
  } else if (data.type === "knackhound:returnAck") {
    returnAckReceived = true;
  }
});
backLink?.addEventListener("click", (event) => {
  if (window.parent === window || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return;
  }
  event.preventDefault();
  returnAckReceived = false;
  const targetHref = backLink.getAttribute("href") || "/";
  const rect = backLink.getBoundingClientRect();
  window.parent.postMessage(
    {
      type: "knackhound:return",
      href: targetHref,
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    },
    location.origin,
  );
  // Guarantee return redirect even if parent shell has not hydrated yet.
  window.setTimeout(() => {
    if (!returnAckReceived) window.top?.location.assign(targetHref);
  }, 320);
});

/* ---------- curated Pinterest display order ---------- */
// Interleave modern preview components with classic interactive effects so every viewport feels varied.
const displayOrder: Entry[] = (() => {
  const modern = ENTRIES.filter((e) => e.origin !== "legacy");
  const classic = ENTRIES.filter((e) => e.origin === "legacy");
  const out: Entry[] = [];
  let mi = 0;
  let ci = 0;
  while (mi < modern.length || ci < classic.length) {
    if (mi < modern.length) out.push(modern[mi++]);
    if (mi < modern.length) out.push(modern[mi++]);
    if (ci < classic.length) out.push(classic[ci++]);
  }
  return out;
})();

const NO_FILTERS: Filters = { q: "", group: "", tech: "", difficulty: "", interaction: "", source: "" };
const F: Filters = { ...NO_FILTERS };

const BENTO_HEIGHTS = [245, 310, 215, 350, 265, 290, 225, 330];
function tileHeight(e: Entry, index: number): number {
  if (e.origin !== "legacy" && e.height) {
    const bump = index % 3 === 0 ? 35 : index % 3 === 1 ? -15 : 10;
    return Math.max(210, Math.min(390, e.height + bump));
  }
  return BENTO_HEIGHTS[(index * 7 + e.id.length) % BENTO_HEIGHTS.length];
}

function tileSourceBadge(e: Entry): { mark: string; label: string } {
  if (e.source === "dithercn") return { mark: "D", label: "Dither" };
  if (e.source === "oversight") return { mark: "S", label: "Section" };
  if (e.source === "video") return { mark: "A", label: "Awwwards" };
  return { mark: "P", label: "Playbook" };
}

function buildTile(e: Entry, index: number): HTMLElement {
  const h = tileHeight(e, index);
  const src = tileSourceBadge(e);
  const stack = techKeys(e).slice(0, 2).join(" · ");
  const article = document.createElement("article");
  article.className = "fx-tile is-pending";
  article.id = e.origin === "legacy" && typeof e.legacyIndex === "number" ? `e${e.legacyIndex + 1}` : `c-${e.id}`;
  article.dataset.id = e.id;
  article.tabIndex = 0;
  article.setAttribute("role", "button");
  article.setAttribute("aria-label", `Inspect ${e.title}`);
  article.style.setProperty("--h", `${h}px`);

  let stageHtml: string;
  if (e.origin === "legacy" && typeof e.legacyIndex === "number") {
    const leg = T[e.legacyIndex];
    const flags = leg?.[4] ?? "";
    const markup = leg?.[5];
    const snippet = leg?.[6] ?? "";
    if (markup === null) {
      stageHtml = `<div class="st cn" data-concept="1"><div class="pb-code-card"><span class="pb-code-dots"><i></i><i></i><i></i></span><code>${esc(snippet)}</code></div></div>`;
    } else {
      stageHtml = `<div class="st" data-i="${e.legacyIndex}" data-f="${flags}"></div>`;
    }
  } else {
    stageHtml = `<div class="pvbox idle" data-id="${esc(e.id)}"><img class="pb-thumb" src="/motion-thumbs/${esc(e.id)}.jpg" alt="${esc(e.title)} preview" loading="${index < 18 ? "eager" : "lazy"}" decoding="async" /><span class="pb-live-tag">LIVE</span></div>`;
  }

  article.innerHTML = `
    <div class="fx-media">${stageHtml}</div>
    <span class="fx-pill-badge" title="${esc(src.label)}">
      <b>${src.mark}</b>
      <span>${esc(e.group)}</span>
    </span>
    <div class="fx-overlay">
      <div class="fx-overlay-text">
        <h3>${esc(e.title)}</h3>
        <p>${esc(stack)} · ${esc(e.difficulty)}</p>
      </div>
      <div class="fx-overlay-acts">
        <button type="button" class="fx-mini-btn cb2" data-copy="${esc(e.id)}" aria-label="Copy prompt for ${esc(e.title)}">Copy prompt</button>
        <span class="fx-mini-open" aria-hidden="true">↗</span>
      </div>
    </div>
  `;
  return article;
}

/* ---------- build shell ---------- */
const introCard = document.createElement("section");
introCard.className = "pb-intro-tile";
introCard.innerHTML = `
  <span class="lb"><span id="cnt"></span> animations · lazy loaded on scroll</span>
  <h1>Motion that wins awards, decoded.</h1>
  <p>Curated web effects with live previews, interactive playgrounds, copy-ready code, and zero-context AI agent prompts.</p>
  <div class="pb-intro-canvas"><canvas id="hc" aria-label="Interactive pixel field"></canvas></div>
  <div class="pb-intro-actions">
    <button type="button" class="bt k cb" data-n="0">Copy agent rules</button>
    <a class="bt" href="#rules">Rules ↓</a>
  </div>
`;

const masonryWrap = document.createElement("div");
masonryWrap.className = "pb-masonry";
masonryWrap.id = "masonry";

const emptyEl = document.createElement("div");
emptyEl.id = "none";
emptyEl.className = "empty";
emptyEl.hidden = true;
emptyEl.textContent = "No animations match these filters.";

const rulesBand = document.createElement("section");
rulesBand.id = "rules";
rulesBand.className = "pb-rules-band";
rulesBand.innerHTML = `
  <div class="pb-rules-head">
    <div>
      <span class="lb">Agent guardrails</span>
      <h2>Rules for your AI coding agent</h2>
      <p>Paste these constraints ahead of any implementation prompt for crisp 60fps output.</p>
    </div>
    <div class="btns">
      <button type="button" class="bt k cb" data-n="0">Copy all rules</button>
      <a class="bt" href="#top">Back to top ↑</a>
    </div>
  </div>
  <div class="pb-rules-grid">
    ${R.map((rule, i) => `<article class="pb-rule-card"><b>RULE ${pad(i + 1)}</b><p>${esc(rule)}</p></article>`).join("")}
  </div>
  <div class="foot"><span>MOTION PLAYBOOK · KNACKHOUND</span><span>${ENTRIES.length} VERIFIED ENTRIES</span></div>
`;

const app = $("#app");
app.replaceChildren(masonryWrap, emptyEl, rulesBand);

const tilesById = new Map<string, { entry: Entry; el: HTMLElement; height: number }>();
displayOrder.forEach((entry, index) => {
  const el = buildTile(entry, index);
  tilesById.set(entry.id, { entry, el, height: tileHeight(entry, index) });
});

/* ---------- navigation pill bar ---------- */
const NAV_LABELS: Record<string, string> = {
  motion: "Motion",
  "3d": "3D",
  webgl: "WebGL",
  dither: "Dither",
  type: "Type",
  ui: "UI",
  gallery: "Galleries",
  sections: "Sections",
  scroll: "Scroll",
};
const shortLabel = (id: string, name: string) =>
  NAV_LABELS[id] ?? name.replace(/ (Effects|Experiences|Animations|Components|& .*)$/, "");

$("#nav").innerHTML =
  `<button type="button" class="pb-nav-pill on" data-g=""><span>All</span></button>` +
  GROUPS.map((g) => `<button type="button" class="pb-nav-pill" data-g="${g.id}"><span>${esc(shortLabel(g.id, g.name))}</span></button>`).join("") +
  `<button type="button" class="pb-nav-pill" data-rules="1"><span>Rules</span></button>` +
  `<span class="pb-nav-indicator" aria-hidden="true"></span>`;

const navEl = $<HTMLElement>("#nav");
const navIndicator = navEl.querySelector<HTMLElement>(".pb-nav-indicator")!;

navEl.addEventListener("pointermove", (e) => {
  const r = navEl.getBoundingClientRect();
  navEl.style.setProperty("--gl-x", `${e.clientX - r.left}px`);
  navEl.style.setProperty("--gl-y", `${e.clientY - r.top}px`);
});

function syncNavIndicator() {
  const active = navEl.querySelector<HTMLElement>(".pb-nav-pill.on");
  if (!active) {
    navIndicator.style.opacity = "0";
    return;
  }
  navIndicator.style.opacity = "1";
  navIndicator.style.width = `${active.offsetWidth}px`;
  navIndicator.style.transform = `translateX(${active.offsetLeft - 5}px)`;
}

/* ---------- tools bar ---------- */
const opt = (v: string, l: string) => `<option value="${v}">${l}</option>`;
$("#tools").innerHTML = `<input type="search" id="q" placeholder="Search ${ENTRIES.length} animations, techniques, creators…" aria-label="Search components" autocomplete="off">
<select id="f-group" aria-label="Category">${opt("", "All categories")}${GROUPS.map((g) => opt(g.id, g.name)).join("")}</select>
<select id="f-tech" aria-label="Technology">${opt("", "Any technology")}${TECH_KEYS.map((t) => opt(t, t)).join("")}</select>
<select id="f-difficulty" aria-label="Difficulty">${opt("", "Any difficulty")}${["beginner", "intermediate", "advanced"].map((d) => opt(d, d)).join("")}</select>
<select id="f-interaction" aria-label="Interaction">${opt("", "Any trigger")}${["auto", "pointer", "scroll", "click", "drag", "keyboard"].map((d) => opt(d, d)).join("")}</select>
<select id="f-source" aria-label="Source">${opt("", "Any source")}${[["playbook", "Classic Playbook"], ["video", "Awwwards"], ["dithercn", "Dithercn"], ["oversight", "Sections"]].map(([v, l]) => opt(v, l)).join("")}</select>
<button class="clr" id="clr" type="button" hidden>Reset</button><span class="cnt" id="shown" aria-live="polite"></span>`;

const ctl = {
  q: $<HTMLInputElement>("#q"),
  group: $<HTMLSelectElement>("#f-group"),
  tech: $<HTMLSelectElement>("#f-tech"),
  difficulty: $<HTMLSelectElement>("#f-difficulty"),
  interaction: $<HTMLSelectElement>("#f-interaction"),
  source: $<HTMLSelectElement>("#f-source"),
};

document.getElementById("search-jump")?.addEventListener("click", () => {
  ctl.q.scrollIntoView({ behavior: "smooth", block: "center" });
  setTimeout(() => ctl.q.focus(), 220);
});

navEl.addEventListener("click", (ev) => {
  const btn = (ev.target as HTMLElement).closest<HTMLButtonElement>(".pb-nav-pill");
  if (!btn) return;
  if (btn.dataset.rules) {
    document.getElementById("rules")?.scrollIntoView({ behavior: "smooth" });
    return;
  }
  const g = btn.dataset.g ?? "";
  ctl.group.value = g;
  applyFilters();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

/* ---------- masonry distribution + scroll reveal ---------- */
function columnCountForWidth(): number {
  const w = window.innerWidth;
  if (w >= 1580) return 5;
  if (w >= 1220) return 4;
  if (w >= 880) return 3;
  if (w >= 560) return 2;
  return 1;
}

let activeCols = 0;
let revealBatch = 0;
const revealIO = new IntersectionObserver(
  (entries) => {
    let localDelay = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target as HTMLElement;
      el.style.transitionDelay = `${Math.min(localDelay * 35, 220)}ms`;
      el.classList.remove("is-pending");
      el.classList.add("is-revealed");
      revealIO.unobserve(el);
      localDelay++;
    }
    revealBatch++;
    if (revealBatch > 9999) revealBatch = 0;
  },
  { threshold: 0.04, rootMargin: "40px 0px" },
);

function layoutMasonry(force = false) {
  const colsCount = columnCountForWidth();
  const visibleItems: Array<{ entry: Entry; el: HTMLElement; height: number }> = [];
  for (const e of displayOrder) {
    const rec = tilesById.get(e.id)!;
    if (matches(e, F)) visibleItems.push(rec);
  }

  emptyEl.hidden = visibleItems.length > 0;
  masonryWrap.hidden = visibleItems.length === 0;

  if (!force && masonryWrap.children.length === colsCount && masonryWrap.dataset.renderedKey === JSON.stringify(F)) {
    return;
  }
  activeCols = colsCount;
  masonryWrap.dataset.renderedKey = JSON.stringify(F);

  const cols: HTMLDivElement[] = [];
  const colHeights: number[] = new Array(colsCount).fill(0);
  for (let i = 0; i < colsCount; i++) {
    const col = document.createElement("div");
    col.className = "pb-col";
    cols.push(col);
  }

  // Pin the editorial intro card at top-left of Column 1 whenever showing a catalog view.
  if (visibleItems.length > 0) {
    cols[0].append(introCard);
    colHeights[0] += 360;
  }

  for (const { el, height } of visibleItems) {
    let minIdx = 0;
    for (let i = 1; i < colsCount; i++) {
      if (colHeights[i] < colHeights[minIdx]) minIdx = i;
    }
    if (colHeights[minIdx] < 2400) {
      const thumb = el.querySelector<HTMLImageElement>(".pb-thumb");
      if (thumb) thumb.loading = "eager";
    }
    cols[minIdx].append(el);
    colHeights[minIdx] += height + 16;
    if (!el.classList.contains("is-revealed")) revealIO.observe(el);
  }

  masonryWrap.replaceChildren(...cols);
  document.dispatchEvent(new Event("pb-layout"));
}

function syncNavPills() {
  navEl.querySelectorAll<HTMLButtonElement>(".pb-nav-pill[data-g]").forEach((btn) => {
    btn.classList.toggle("on", (btn.dataset.g ?? "") === F.group);
  });
  syncNavIndicator();
}

function applyFilters() {
  F.q = ctl.q.value.trim();
  (["group", "tech", "difficulty", "interaction", "source"] as const).forEach(
    (k) => ((F as unknown as Record<string, string>)[k] = ctl[k].value),
  );
  let shown = 0;
  for (const e of displayOrder) if (matches(e, F)) shown++;
  const activeFilter = Object.values(F).some(Boolean);
  $("#clr").hidden = !activeFilter;
  $("#shown").textContent = activeFilter ? `${shown} of ${ENTRIES.length}` : `${ENTRIES.length} animations`;
  syncNavPills();
  layoutMasonry(true);
  schedulePreviews();
}

let filterFrame = 0;
function scheduleFilters() {
  if (filterFrame) return;
  filterFrame = requestAnimationFrame(() => {
    filterFrame = 0;
    applyFilters();
  });
}
ctl.q.addEventListener("input", scheduleFilters);
Object.values(ctl).forEach((control) => {
  if (control !== ctl.q) control.addEventListener("change", applyFilters);
});
$("#clr").addEventListener("click", () => {
  ctl.q.value = "";
  (["group", "tech", "difficulty", "interaction", "source"] as const).forEach((k) => (ctl[k].value = ""));
  applyFilters();
});

// Deep link ?q=... and ?category=...
{
  const sp = new URLSearchParams(location.search);
  if (sp.get("q")) ctl.q.value = sp.get("q")!;
  if (sp.get("category")) ctl.group.value = sp.get("category")!;
}

/* ---------- lazy viewport iframe previews ---------- */
const narrow = matchMedia("(max-width: 720px)");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
interface Slot {
  box: HTMLElement;
  e: Entry;
  frame?: HTMLIFrameElement;
  failed?: boolean;
}
const near = new Set<Slot>();
const active = new Set<Slot>();
const recentHovered: Slot[] = [];
let hoveredSlot: Slot | null = null;
let detailOpen = false;
let detailTrigger: HTMLElement | undefined;
let previewFrame = 0;
const slots = new Map<HTMLElement, Slot>();
const VW = 560;

function markHovered(slot: Slot) {
  const idx = recentHovered.indexOf(slot);
  if (idx !== -1) recentHovered.splice(idx, 1);
  recentHovered.unshift(slot);
  if (recentHovered.length > 4) recentHovered.length = 4;
}

export function previewUrl(e: Entry, extra: Record<string, string> = {}): string {
  const q = new URLSearchParams({
    id: e.previewId ?? e.id,
    k: e.render === "react" ? "react" : e.render,
    theme,
    ...extra,
  });
  return `preview.html?${q}`;
}

function fit(s: Slot) {
  if (!s.frame) return;
  const w = s.box.clientWidth;
  const h = s.box.clientHeight;
  if (!w || !h) return;
  const vw = Math.max(w, Math.min(VW, w * 1.45));
  const k = w / vw;
  const wrap = s.frame.parentElement as HTMLElement;
  wrap.style.width = vw + "px";
  wrap.style.height = h / k + "px";
  wrap.style.transform = `scale(${k})`;
}

function release(s: Slot) {
  if (!s.frame) return;
  s.frame.contentWindow?.postMessage({ pb: 1, type: "pause" }, location.origin);
  active.delete(s);
  sizes.unobserve(s.box);
  s.frame.parentElement!.remove();
  s.frame = undefined;
  s.box.classList.add("idle");
  s.box.querySelector(".pvo")?.remove();
}

function acquire(s: Slot) {
  if (s.frame) return;
  const wrap = document.createElement("div");
  wrap.className = "pf2";
  const f = document.createElement("iframe");
  f.dataset.pb = s.e.id;
  f.title = `${s.e.title} preview`;
  f.loading = "eager";
  f.setAttribute("sandbox", "allow-scripts allow-same-origin");
  f.addEventListener(
    "load",
    () => {
      window.setTimeout(() => {
        if (s.frame === f) wrap.classList.add("is-ready");
      }, 850);
    },
    { once: true },
  );
  f.src = previewUrl(s.e);
  wrap.append(f);
  s.box.append(wrap);
  s.frame = f;
  active.add(s);
  sizes.observe(s.box);
  const b = document.createElement("button");
  b.className = "pvo";
  b.type = "button";
  b.textContent = "Interact";
  b.setAttribute("aria-pressed", "false");
  b.addEventListener("click", (ev) => {
    ev.stopPropagation();
    const on = s.box.classList.toggle("idle") === false;
    b.textContent = on ? "Release" : "Interact";
    b.setAttribute("aria-pressed", String(on));
  });
  s.box.append(b);
  fit(s);
}

const sizes = new ResizeObserver((entries) => {
  for (const { target } of entries) {
    const slot = slots.get(target as HTMLElement);
    if (slot) fit(slot);
  }
});

let acquireQueue: Slot[] = [];
let acquireTimer = 0;

function flushAcquireQueue() {
  acquireTimer = 0;
  while (acquireQueue.length) {
    const next = acquireQueue.shift()!;
    if (next.frame || next.failed || !next.box.isConnected || detailOpen || document.hidden) continue;
    if (!near.has(next) && next !== hoveredSlot) continue;
    acquire(next);
    break;
  }
  if (acquireQueue.length) {
    acquireTimer = window.setTimeout(flushAcquireQueue, 70);
  }
}

function rebalance() {
  if (detailOpen || document.hidden) {
    acquireQueue = [];
    if (acquireTimer) {
      window.clearTimeout(acquireTimer);
      acquireTimer = 0;
    }
    active.forEach(release);
    return;
  }
  const constrained = reduced.matches || nav.connection?.saveData || (nav.deviceMemory ?? 8) <= 4;
  const max = constrained ? 1 : narrow.matches ? 2 : 3;
  const maxHeavy = constrained || narrow.matches ? 1 : 2;
  const want = new Set<Slot>();
  let heavy = 0;

  const candidates = new Set<Slot>();
  if (hoveredSlot && !hoveredSlot.failed && hoveredSlot.box.isConnected) candidates.add(hoveredSlot);
  for (const slot of active) {
    if (!slot.box.classList.contains("idle")) candidates.add(slot);
  }
  if (!constrained) {
    for (const slot of recentHovered) {
      if (near.has(slot)) candidates.add(slot);
    }
  }

  for (const slot of candidates) {
    if (want.size >= max) break;
    if ((!near.has(slot) && slot !== hoveredSlot) || slot.failed || !slot.box.isConnected) continue;
    const expensive = slot.e.render === "webgl" || slot.e.render === "react";
    if (expensive && heavy >= maxHeavy) continue;
    want.add(slot);
    if (expensive) heavy++;
  }
  for (const slot of active) if (!want.has(slot)) release(slot);

  acquireQueue = [];
  for (const slot of want) {
    if (slot.frame) continue;
    if (slot === hoveredSlot || active.size === 0) acquire(slot);
    else acquireQueue.push(slot);
  }
  if (acquireQueue.length && !acquireTimer) {
    acquireTimer = window.setTimeout(flushAcquireQueue, 70);
  }
}

function schedulePreviews() {
  if (previewFrame) return;
  previewFrame = requestAnimationFrame(() => {
    previewFrame = 0;
    rebalance();
  });
}

const io = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      const slot = slots.get(entry.target as HTMLElement);
      if (!slot) continue;
      if (entry.isIntersecting) near.add(slot);
      else near.delete(slot);
    }
    schedulePreviews();
  },
  { rootMargin: "140px 0px" },
);

for (const { el, entry } of tilesById.values()) {
  const box = el.querySelector<HTMLElement>(".pvbox[data-id]");
  if (!box) continue;
  const slot: Slot = { box, e: entry };
  slots.set(box, slot);
  io.observe(box);
  el.addEventListener("pointerenter", () => {
    hoveredSlot = slot;
    markHovered(slot);
    if (!slot.frame && !slot.failed) schedulePreviews();
  });
  el.addEventListener("focusin", () => {
    hoveredSlot = slot;
    markHovered(slot);
    if (!slot.frame && !slot.failed) schedulePreviews();
  });
  el.addEventListener("pointerleave", () => {
    if (hoveredSlot === slot) hoveredSlot = null;
  });
}

applyFilters();
$("#cnt").textContent = String(ENTRIES.length);
legacyBuild();
legacyInit();
(window as unknown as { __pbLegacyPrompt: (i: number) => string }).__pbLegacyPrompt = (i) => {
  const e = ENTRIES.find((x) => x.origin === "legacy" && x.legacyIndex === i)!;
  return buildPrompt({ entry: e, agent: "universal", params: [], config: {} });
};

window.addEventListener("resize", () => {
  syncNavIndicator();
  if (columnCountForWidth() !== activeCols) layoutMasonry();
});
requestAnimationFrame(syncNavIndicator);

narrow.addEventListener("change", schedulePreviews);
reduced.addEventListener("change", schedulePreviews);
document.addEventListener("pb-layout", schedulePreviews);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) active.forEach(release);
  else schedulePreviews();
});
addEventListener("pagehide", () => active.forEach(release));
addEventListener("pageshow", schedulePreviews);

addEventListener("message", (event) => {
  if (event.origin !== location.origin || event.data?.pb !== 1) return;
  const slot = [...active].find(({ frame }) => frame?.contentWindow === event.source);
  if (!slot) return;
  if (event.data.type === "ready") {
    slot.frame?.parentElement?.classList.add("is-ready");
    return;
  }
  if (event.data.type === "error") {
    slot.failed = true;
    release(slot);
    schedulePreviews();
  }
});

/* ---------- actions ---------- */
async function promptFor(e: Entry): Promise<string> {
  const params = await getParams(e);
  return buildPrompt({ entry: e, agent: "universal", params, config: defaultsOf(params) });
}

document.addEventListener("click", async (ev) => {
  const t = ev.target as HTMLElement;
  const cp = t.closest<HTMLButtonElement>("[data-copy]");
  if (cp) {
    ev.stopPropagation();
    if (cp.dataset.busy) return;
    cp.dataset.busy = "1";
    const orig = cp.textContent;
    const ok = await promptFor(BY_ID.get(cp.dataset.copy!)!).then(copyText).catch(() => false);
    cp.textContent = ok ? "Copied ✓" : "Failed";
    setTimeout(() => {
      cp.textContent = orig;
      delete cp.dataset.busy;
    }, 1300);
    return;
  }

  if (t.closest(".pvo, .cb2, .pb-intro-tile, #rules, .tools")) return;
  const tile = t.closest<HTMLElement>(".fx-tile[data-id]");
  if (tile?.dataset.id) {
    detailTrigger = tile;
    go(tile.dataset.id);
  }
});

document.addEventListener("keydown", (ev) => {
  if (ev.key !== "Enter" && ev.key !== " ") return;
  const tile = (ev.target as HTMLElement).closest<HTMLElement>(".fx-tile[data-id]");
  if (!tile || (ev.target as HTMLElement).closest("button, a, input")) return;
  ev.preventDefault();
  detailTrigger = tile;
  go(tile.dataset.id!);
});

/* ---------- routing: #/c/<id> opens Split Lightbox ---------- */
let fromList = false;
function go(id: string) {
  fromList = true;
  location.hash = `/c/${id}`;
}
function route() {
  const m = /^#\/c\/(.+)$/.exec(location.hash);
  let e: Entry | undefined;
  try {
    if (m) e = BY_ID.get(decodeURIComponent(m[1]));
  } catch { /* malformed hash */ }
  detailOpen = Boolean(e);
  document.body.toggleAttribute("data-detail-open", detailOpen);
  $("#top").inert = detailOpen;
  $(".top").inert = detailOpen;
  document.dispatchEvent(new Event("pb-detail"));
  if (detailOpen) active.forEach(release);
  else schedulePreviews();
  if (e) {
    document.body.style.overflow = "hidden";
    openDetail(e, {
      theme,
      onClose: () => {
        if (fromList) history.back();
        else {
          history.replaceState(null, "", location.pathname + location.search);
          route();
        }
        fromList = false;
      },
      onSelect: (simId) => {
        history.replaceState(null, "", `#/c/${simId}`);
        route();
      },
    });
  } else {
    closeDetail();
    document.body.style.overflow = "";
    if (detailTrigger?.isConnected) detailTrigger.focus({ preventScroll: true });
    detailTrigger = undefined;
  }
}
addEventListener("hashchange", route);
route();

function notifyParentGridReady() {
  if (window.parent === window) return;
  const imgs = Array.from(document.querySelectorAll<HTMLImageElement>("#masonry .pb-thumb")).filter(
    (img) => img.loading === "eager",
  );
  const waitDecode = Promise.allSettled(
    imgs.map((img) => {
      if (img.complete && img.naturalWidth > 0) return Promise.resolve();
      if (typeof img.decode === "function") return img.decode().catch(() => {});
      return new Promise<void>((res) => {
        img.addEventListener("load", () => res(), { once: true });
        img.addEventListener("error", () => res(), { once: true });
      });
    }),
  );
  const ceiling = new Promise<void>((res) => window.setTimeout(res, 1100));
  Promise.race([waitDecode, ceiling]).then(() => {
    requestAnimationFrame(() => {
      window.parent.postMessage({ pb: 1, type: "knackhound:playbookGridReady" }, location.origin);
    });
  });
}
notifyParentGridReady();
