/**
 * About section (variants: stats, timeline) for the invented company Fieldnote.
 *  stats    - a mission statement beside four counters that count up when they scroll into view
 *  timeline - a horizontally scrollable milestone line with a draggable-by-scroll track and previous / next buttons
 * Counting uses requestAnimationFrame with an ease-out curve and a final exact value; reduced motion shows the final numbers.
 */
import { createRuntime, defaultsOf, type Handle, type ParamDef } from "../_lib/runtime";
import { applyTone, BASE_CSS, esc, icon, reveal, sectionRoot, TONES, type Tone } from "../_lib/section";

export const params: ParamDef[] = [
  { key: "variant", label: "Variant", type: "select", options: ["stats", "timeline"], default: "stats" },
  { key: "headline", label: "Headline", type: "text", default: "We build calm software for busy small teams." },
  { key: "duration", label: "Count-up duration (s)", type: "range", min: 0.4, max: 4, step: 0.1, default: 1.6 },
  { key: "tone", label: "Tone", type: "select", options: TONES, default: "light" },
  { key: "accent", label: "Accent", type: "color", default: "#3d5afe" },
];
export interface Options {
  variant: "stats" | "timeline";
  headline: string;
  duration: number;
  tone: Tone;
  accent: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `${BASE_CSS}
.pb-ab .w{max-width:1080px;margin:0 auto;padding:clamp(28px,6vw,72px) clamp(16px,4vw,40px)}
.pb-ab h2{font-size:clamp(28px,4.8vw,64px);line-height:1;letter-spacing:-.03em;max-width:13em;margin:.4em 0 .6em}
.pb-ab .cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(18px,4vw,56px);align-items:center}
@media (max-width:760px){.pb-ab .cols{grid-template-columns:1fr}}
.pb-ab .st{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.pb-ab .stat{padding:clamp(16px,2.6vw,26px)}
.pb-ab .stat b{display:block;font-size:clamp(34px,5vw,60px);line-height:1;letter-spacing:-.04em;font-variant-numeric:tabular-nums}
.pb-ab .stat span{display:block;margin-top:.6em;font-size:13px;color:var(--muted)}
.pb-ab .stat:nth-child(2){transform:translateY(14px)}.pb-ab .stat:nth-child(4){transform:translateY(14px)}
.pb-ab .tl{display:flex;gap:0;overflow-x:auto;scroll-snap-type:x mandatory;padding:34px 4px 14px;scrollbar-width:thin;position:relative}
.pb-ab .tl::before{content:"";position:absolute;left:0;right:0;top:44px;height:2px;background:var(--line)}
.pb-ab .ms{flex:0 0 min(70%,260px);scroll-snap-align:start;position:relative;padding:0 18px 0 0}
.pb-ab .ms::before{content:"";position:absolute;left:0;top:-4px;width:20px;height:20px;border-radius:50%;background:var(--bg);border:2px solid var(--ac);box-shadow:0 0 0 5px color-mix(in srgb,var(--ac) 16%,transparent)}
.pb-ab .ms.last::before{background:var(--ac)}
.pb-ab .ms>.mono{display:block;margin-left:32px;line-height:12px}
.pb-ab .ms h3{margin-top:22px;font-size:clamp(22px,3vw,32px);letter-spacing:-.02em}.pb-ab .ms p{font-size:14px;color:var(--muted);margin-top:.5em}
.pb-ab .nav{display:flex;gap:8px;margin-top:14px}.pb-ab .nav .btn{padding:.7em .9em}
`;
const STATS: [number, string, string, string][] = [
  [2418, "", "teams plan their week here", ""],
  [38, "", "countries, one shared calendar", ""],
  [4.9, "", "average support rating, out of 5", ""],
  [11, "", "people, no investors' deck required", ""],
];
const MILES: [string, string, string][] = [
  ["2021", "A shared page", "Mira builds a one-page planner for her three-person studio. Friends ask for it."],
  ["2022", "First paying team", "Fieldnote opens to the public with boards, notes and a very small price list."],
  ["2023", "Quick capture", "One key from any app. The most requested feature, shipped in six weeks."],
  ["2024", "Weekly summary", "The Friday summary arrives and meetings drop by a third for early teams."],
  ["2025", "Time zones", "Due dates in local time, finally. Fewer than ten emails about it since."],
  ["2026", "Today", "Eleven people, one shared calendar, and a long list of things not to build."],
];

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-section-about", css);
  let o: Options = { ...defaults, ...options };
  if (options.variant === "timeline" && options.headline === undefined) o.headline = "Five years of small, deliberate steps";
  const root = sectionRoot(host, "About", "pb-ab");
  rt.onDestroy(() => root.remove());
  let ioStop: (() => void) | null = null;

  function countUp(el: HTMLElement) {
    const to = Number(el.dataset.to);
    const dec = String(to).includes(".") ? 1 : 0;
    const fmt = (v: number) => v.toLocaleString("en", { minimumFractionDigits: dec, maximumFractionDigits: dec });
    if (rt.reduced) {
      el.textContent = fmt(to);
      return;
    }
    const t0 = performance.now();
    const dur = o.duration * 1000;
    const step = () => {
      if (!el.isConnected) return;
      const k = Math.min(1, (performance.now() - t0) / dur);
      el.textContent = fmt(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
      else el.textContent = fmt(to);
    };
    step();
  }
  function build() {
    applyTone(root, o.tone, o.accent);
    ioStop?.();
    ioStop = null;
    const stats = `<div class="cols"><div class="rv"><p class="mono muted">About</p><h2 class="serif">${esc(o.headline)}</h2><p class="muted" style="max-width:30em">We started as a studio that could not find a planner that fit on one screen. So we built one, and kept it small on purpose.</p></div><div class="st">${STATS.map((s, i) => `<div class="card stat rv" data-i="${i}"><b class="serif" data-to="${s[0]}">0</b><span>${s[2]}</span></div>`).join("")}</div></div>`;
    const tl = `<div class="rv"><p class="mono muted">Our story</p><h2 class="serif">${esc(o.headline)}</h2></div><div class="tl rv" tabindex="0" aria-label="Milestones, scrollable">${MILES.map((m, i) => `<article class="ms ${i === MILES.length - 1 ? "last" : ""}"><span class="mono muted">${m[0]}</span><h3 class="serif">${m[1]}</h3><p>${m[2]}</p></article>`).join("")}</div><div class="nav"><button class="btn ghost" type="button" data-n="-1" aria-label="Earlier">${icon("arrow", 14).replace("<path", '<path transform="rotate(180 12 12)"')}</button><button class="btn ghost" type="button" data-n="1" aria-label="Later">${icon("arrow", 14)}</button></div>`;
    root.innerHTML = `<div class="w">${o.variant === "stats" ? stats : tl}</div>`;
    reveal(rt, root);
    if (o.variant === "stats") {
      const els = [...root.querySelectorAll<HTMLElement>("[data-to]")];
      if (typeof IntersectionObserver === "undefined" || rt.reduced) els.forEach(countUp);
      else {
        const io = new IntersectionObserver(
          (en) =>
            en.forEach((x) => {
              if (x.isIntersecting) {
                const b = x.target.querySelector<HTMLElement>("[data-to]");
                if (b) countUp(b);
                io.unobserve(x.target);
              }
            }),
          { root, threshold: 0.3 },
        );
        root.querySelectorAll(".stat").forEach((c) => io.observe(c));
        ioStop = () => io.disconnect();
        rt.onDestroy(() => io.disconnect());
      }
    } else {
      const tlEl = root.querySelector<HTMLElement>(".tl")!;
      root.querySelectorAll<HTMLElement>("[data-n]").forEach((b) => {
        b.onclick = () => tlEl.scrollBy({ left: Number(b.dataset.n) * ((tlEl.firstElementChild as HTMLElement).offsetWidth), behavior: rt.reduced ? "auto" : "smooth" });
      });
    }
  }
  build();

  return rt.handle<Options>({
    update(n) {
      const v = o.variant;
      o = { ...o, ...n };
      if (o.variant !== v && n.headline === undefined) o.headline = o.variant === "timeline" ? "Five years of small, deliberate steps" : "We build calm software for busy small teams.";
      build();
    },
    replay() {
      root.scrollTop = 0;
      build();
    },
  });
}
