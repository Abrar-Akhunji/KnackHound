import "./legacy.css";
import "./platform.css";
import { legacyBuild, legacyInit, C } from "./legacy.js";
import { ENTRIES, BY_ID, GROUPS, LEGACY_GROUP, NO_FILTERS, TECH_KEYS, matches, techKeys, type Entry, type Filters, type GroupId } from "../registry";
import { buildPrompt } from "../lib/prompt";
import { getParams, defaultsOf } from "../lib/params";
import { closeDetail, openDetail, copyText } from "./detail";

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const root = document.documentElement;
const pad = (n: number) => String(n).padStart(2, "0");

/* ---------- theme ---------- */
type Theme = "system" | "light" | "dark";
const THEMES: Theme[] = ["system", "light", "dark"];
let theme: Theme = "system";
try {
  const t = localStorage.getItem("pb-theme");
  if (t === "light" || t === "dark") theme = t;
} catch { /* storage may be unavailable */ }
function applyTheme() {
  if (theme === "system") root.removeAttribute("data-theme");
  else root.dataset.theme = theme;
  $("#theme").textContent = theme === "dark" ? "☾" : theme === "light" ? "☀" : "◐";
  $("#theme").setAttribute("aria-label", `Theme: ${theme}. Switch theme`);
  document.querySelectorAll<HTMLIFrameElement>("iframe[data-pb]").forEach((f) => f.contentWindow?.postMessage({ pb: 1, type: "theme", value: theme }, location.origin));
  document.dispatchEvent(new CustomEvent("pb-theme", { detail: theme }));
}
$("#theme").addEventListener("click", () => {
  theme = THEMES[(THEMES.indexOf(theme) + 1) % 3];
  try {
    if (theme === "system") localStorage.removeItem("pb-theme");
    else localStorage.setItem("pb-theme", theme);
  } catch {
    /* ignore */
  }
  applyTheme();
});
applyTheme();

/* ---------- page ---------- */
const L = legacyBuild();
const legacyCats = Object.keys(C);
const byGroup = new Map<GroupId, Entry[]>(GROUPS.map((g) => [g.id, []]));
ENTRIES.filter((e) => e.origin !== "legacy").forEach((e) => byGroup.get(e.group)!.push(e));
const legacyEntries = ENTRIES.filter((e) => e.origin === "legacy");

const hintFor = (e: Entry) =>
  e.interaction.includes("scroll") ? "Scrolls by itself; scroll inside to take over." : e.interaction.includes("pointer") ? "Move your pointer over it." : e.interaction.includes("drag") ? "Drag it." : e.interaction.includes("click") ? "Click or tap it." : "Plays on its own.";

function cardHtml(e: Entry, alt: boolean): string {
  const tech = techKeys(e).slice(0, 3).map((t) => `<span class="badge">${esc(t)}</span>`).join("");
  return `<article class="fx nw${alt ? " alt" : ""}" id="c-${esc(e.id)}" data-id="${esc(e.id)}"><div class="tx2"><span class="idx"><span class="badge n">${e.source === "dithercn" ? "Dithercn" : e.source === "oversight" ? "Section" : "New"}</span><span class="badge">${e.difficulty}</span></span><h3>${esc(e.title)}</h3><p>${esc(e.summary)}</p><div class="chips">${tech}${e.interaction.map((i) => `<span class="badge">${i}</span>`).join("")}</div><span class="hint">${hintFor(e)}</span></div><div class="vis"><div class="pvbox idle" data-id="${esc(e.id)}" style="--h:${e.height ?? 280}px"><div class="ph2">Preview loads on scroll</div></div></div><div class="ft two"><button class="cb2" data-open="${esc(e.id)}">Open details →</button><button class="cb2" data-copy="${esc(e.id)}">Copy prompt →</button></div></article>`;
}

const legacyByCat = new Map<string, Entry[]>();
for (const e of legacyEntries) {
  const cat = legacyCats.find((c) => LEGACY_GROUP[c] === e.group && e.tags[0] === C[c][0].toLowerCase())!;
  (legacyByCat.get(cat) ?? legacyByCat.set(cat, []).get(cat)!).push(e);
}

let html = "";
GROUPS.forEach((g, gi) => {
  const fresh = byGroup.get(g.id)!;
  const cats = legacyCats.filter((c) => LEGACY_GROUP[c] === g.id);
  const total = fresh.length + cats.reduce((n, c) => n + (legacyByCat.get(c)?.length ?? 0), 0);
  html += `<section id="g-${g.id}" class="row grp" data-group="${g.id}"><span class="lb">${pad(gi + 1)} — ${total} components</span><h2>${g.name}</h2><p>${g.blurb}</p></section>`;
  if (fresh.length) html += `<div class="gwrap" data-group="${g.id}">${fresh.map((e, i) => cardHtml(e, i % 2 === 1)).join("")}</div>`;
  for (const c of cats) html += `<div class="gwrap lc" data-group="${g.id}" data-cat="${c}">${L.H[c]}</div>`;
});
html += `<div id="none" class="empty" hidden>No components match these filters.</div>${L.rules}${L.cta}`;
$("#app").innerHTML = html;
$("#cnt").textContent = String(ENTRIES.length);
legacyInit();

/* classic effects keep their cards; add a Details entry point */
const elFor = new Map<string, HTMLElement>();
for (const e of ENTRIES) {
  const el = e.origin === "legacy" ? document.getElementById(`e${e.legacyIndex! + 1}`) : document.getElementById(`c-${e.id}`);
  if (el) {
    elFor.set(e.id, el);
    el.dataset.id = e.id;
  }
  if (e.origin === "legacy" && el) {
    const ft = el.querySelector(".ft");
    if (ft) {
      const b = document.createElement("button");
      b.className = "det";
      b.dataset.open = e.id;
      b.textContent = "Details →";
      ft.append(b);
    }
  }
}
(window as unknown as { __pbLegacyPrompt: (i: number) => string }).__pbLegacyPrompt = (i) => {
  const e = legacyEntries[i];
  return buildPrompt({ entry: e, agent: "universal", params: [], config: {} });
};

/* ---------- nav ---------- */
$("#nav").innerHTML = GROUPS.map((g) => `<a href="#g-${g.id}" data-g="${g.id}">${g.name.replace(/ (Effects|Experiences|Animations|Components|& .*)$/, "")}</a>`).join("") + `<a href="#rules">Rules</a>`;
const navLinks = [...document.querySelectorAll<HTMLAnchorElement>("#nav a[data-g]")];
const groupHeadings = [...document.querySelectorAll<HTMLElement>(".row.grp")];
const navObserver = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const group = (entry.target as HTMLElement).dataset.group;
    navLinks.forEach((link) => link.classList.toggle("on", link.dataset.g === group));
  }
}, { rootMargin: "-20% 0px -75% 0px" });
groupHeadings.forEach((heading) => navObserver.observe(heading));

/* ---------- toolbar: search + filters ---------- */
const opt = (v: string, l: string) => `<option value="${v}">${l}</option>`;
$("#tools").innerHTML = `<input type="search" id="q" placeholder="Search ${ENTRIES.length} components, techniques, sources…" aria-label="Search components" autocomplete="off">
<select id="f-group" aria-label="Category">${opt("", "All categories")}${GROUPS.map((g) => opt(g.id, g.name)).join("")}</select>
<select id="f-tech" aria-label="Technology">${opt("", "Any technology")}${TECH_KEYS.map((t) => opt(t, t)).join("")}</select>
<select id="f-difficulty" aria-label="Difficulty">${opt("", "Any difficulty")}${["beginner", "intermediate", "advanced"].map((d) => opt(d, d)).join("")}</select>
<select id="f-interaction" aria-label="Interaction">${opt("", "Any interaction")}${["auto", "pointer", "scroll", "click", "drag", "keyboard"].map((d) => opt(d, d)).join("")}</select>
<select id="f-source" aria-label="Source">${opt("", "Any source")}${[["playbook", "Classic Playbook"], ["video", "Video-derived"], ["dithercn", "Dithercn"], ["oversight", "Website sections"]].map(([v, l]) => opt(v, l)).join("")}</select>
<button class="clr" id="clr" type="button" hidden>Clear</button><span class="cnt" id="shown" aria-live="polite"></span>`;

const F: Filters = { ...NO_FILTERS };
const ctl = {
  q: $<HTMLInputElement>("#q"),
  group: $<HTMLSelectElement>("#f-group"),
  tech: $<HTMLSelectElement>("#f-tech"),
  difficulty: $<HTMLSelectElement>("#f-difficulty"),
  interaction: $<HTMLSelectElement>("#f-interaction"),
  source: $<HTMLSelectElement>("#f-source"),
};
const wrappers = [...document.querySelectorAll<HTMLElement>(".gwrap")].map((element) => ({
  element, cards: [...element.querySelectorAll<HTMLElement>("article.fx")],
}));
function applyFilters() {
  F.q = ctl.q.value.trim();
  (["group", "tech", "difficulty", "interaction", "source"] as const).forEach((k) => ((F as unknown as Record<string, string>)[k] = ctl[k].value));
  let shown = 0;
  const perGroup = new Map<string, number>();
  for (const e of ENTRIES) {
    const el = elFor.get(e.id);
    if (!el) continue;
    const ok = matches(e, F);
    el.hidden = !ok;
    if (ok) {
      shown++;
      perGroup.set(e.group, (perGroup.get(e.group) ?? 0) + 1);
    }
  }
  for (const { element, cards } of wrappers) element.hidden = !cards.some((card) => !card.hidden);
  groupHeadings.forEach((heading) => (heading.hidden = !perGroup.get(heading.dataset.group!)));
  const active = Object.values(F).some(Boolean);
  $("#none").hidden = shown > 0;
  $("#clr").hidden = !active;
  $("#shown").textContent = active ? `${shown} of ${ENTRIES.length}` : `${ENTRIES.length} components`;
  document.dispatchEvent(new Event("pb-layout"));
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
// deep link ?q=… and ?category=…
{
  const sp = new URLSearchParams(location.search);
  if (sp.get("q")) ctl.q.value = sp.get("q")!;
  if (sp.get("category")) ctl.group.value = sp.get("category")!;
}
applyFilters();

/* ---------- lazy isolated previews ---------- */
const narrow = matchMedia("(max-width: 720px)");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
interface Slot { box: HTMLElement; e: Entry; frame?: HTMLIFrameElement; failed?: boolean }
const near = new Set<Slot>();
const active = new Set<Slot>();
let detailOpen = false;
let detailTrigger: HTMLElement | undefined;
let previewFrame = 0;
const slots = new Map<HTMLElement, Slot>();
const VW = 640;

export function previewUrl(e: Entry, extra: Record<string, string> = {}): string {
  const q = new URLSearchParams({ id: e.previewId ?? e.id, k: e.render === "react" ? "react" : e.render, theme, ...extra });
  return `preview.html?${q}`;
}

function fit(s: Slot) {
  if (!s.frame) return;
  const w = s.box.clientWidth, h = s.box.clientHeight;
  if (!w || !h) return;
  const vw = Math.max(w, Math.min(VW, w * 1.5));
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
  s.box.querySelector(".ph2")?.remove();
  s.box.insertAdjacentHTML("afterbegin", s.failed
    ? '<div class="ph2">Preview unavailable. Open details to retry.</div>'
    : '<div class="ph2">Preview loads in view</div>');
}
function acquire(s: Slot) {
  if (s.frame) return;
  s.box.querySelector(".ph2")?.remove();
  const wrap = document.createElement("div");
  wrap.className = "pf2";
  const f = document.createElement("iframe");
  f.dataset.pb = s.e.id;
  f.title = `${s.e.title} preview`;
  f.loading = "eager";
  f.setAttribute("sandbox", "allow-scripts allow-same-origin");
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
  b.addEventListener("click", () => {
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
function rebalance() {
  if (detailOpen || document.hidden) {
    active.forEach(release);
    return;
  }
  const constrained = reduced.matches || nav.connection?.saveData || (nav.deviceMemory ?? 8) <= 4;
  const max = constrained ? 1 : narrow.matches ? 2 : 4;
  const maxHeavy = constrained || narrow.matches ? 1 : 2;
  const want = new Set<Slot>();
  let heavy = 0;
  // Prefer an already-running frame while it remains near the viewport.
  for (const slot of new Set([...active, ...near])) {
    if (want.size >= max) break;
    if (!near.has(slot) || slot.failed || slot.box.closest("[hidden]")) continue;
    const expensive = slot.e.render === "webgl" || slot.e.render === "react";
    if (expensive && heavy >= maxHeavy) continue;
    want.add(slot);
    if (expensive) heavy++;
  }
  for (const slot of active) if (!want.has(slot)) release(slot);
  for (const slot of want) acquire(slot);
}
function schedulePreviews() {
  if (previewFrame) return;
  previewFrame = requestAnimationFrame(() => {
    previewFrame = 0;
    rebalance();
  });
}
const io = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    const slot = slots.get(entry.target as HTMLElement)!;
    if (entry.isIntersecting) near.add(slot);
    else near.delete(slot);
  }
  schedulePreviews();
}, { rootMargin: "100px 0px" });
document.querySelectorAll<HTMLElement>(".pvbox[data-id]").forEach((box) => {
  slots.set(box, { box, e: BY_ID.get(box.dataset.id!)! });
  io.observe(box);
});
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
  if (event.origin !== location.origin || event.data?.pb !== 1 || event.data.type !== "error") return;
  const slot = [...active].find(({ frame }) => frame?.contentWindow === event.source);
  if (!slot) return;
  slot.failed = true;
  release(slot);
  schedulePreviews();
});

/* ---------- actions ---------- */
async function promptFor(e: Entry): Promise<string> {
  const params = await getParams(e);
  return buildPrompt({ entry: e, agent: "universal", params, config: defaultsOf(params) });
}
document.addEventListener("click", async (ev) => {
  const t = ev.target as HTMLElement;
  const open = t.closest<HTMLElement>("[data-open]");
  if (open) {
    detailTrigger = open;
    return void go(open.dataset.open!);
  }
  const cp = t.closest<HTMLButtonElement>("[data-copy]");
  if (cp && !cp.dataset.busy) {
    cp.dataset.busy = "1";
    const o = cp.textContent;
    const ok = await promptFor(BY_ID.get(cp.dataset.copy!)!).then(copyText).catch(() => false);
    cp.textContent = ok ? "Copied ✓" : "Copy failed";
    setTimeout(() => { cp.textContent = o; delete cp.dataset.busy; }, 1300);
  }
});

/* ---------- routing: #/c/<id> opens the detail view ---------- */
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
  } catch { /* a malformed fragment is not an effect ID */ }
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
        else location.hash = `g-${e.group}`;
        fromList = false;
      },
    });
  } else {
    closeDetail();
    document.body.style.overflow = "";
    if (detailTrigger?.isConnected && !detailTrigger.closest("[hidden]")) detailTrigger.focus({ preventScroll: true });
    detailTrigger = undefined;
  }
}
addEventListener("hashchange", route);
route();
