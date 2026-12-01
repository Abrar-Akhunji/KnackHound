/**
 * Features section (variants: grid, bento, zigzag, values, tabs, showcase) for the invented product Fieldnote.
 *  grid     - six icon cards with a hover lift
 *  bento    - an asymmetric board of mini visualisations (bars, toggles, avatars, sparkline)
 *  zigzag   - alternating copy and picture rows
 *  values   - a numbered list where the hovered or focused value expands
 *  tabs     - vertical feature tabs beside a changing picture panel (auto-advance, pauses on hover)
 *  showcase - a scroll-snap carousel of product cards with arrows and dots
 * HTML + CSS with small bits of state. All copy and pictures are invented / generated.
 */
import { createRuntime, defaultsOf, type Handle, type ParamDef } from "../_lib/runtime";
import { applyTone, BASE_CSS, esc, fillPics, icon, reveal, sectionRoot, TONES, type Tone } from "../_lib/section";

type Variant = "grid" | "bento" | "zigzag" | "values" | "tabs" | "showcase";
const VARIANTS: Variant[] = ["grid", "bento", "zigzag", "values", "tabs", "showcase"];
export const params: ParamDef[] = [
  { key: "variant", label: "Variant", type: "select", options: VARIANTS, default: "grid" },
  { key: "eyebrow", label: "Eyebrow", type: "text", default: "Features" },
  { key: "headline", label: "Headline", type: "text", default: "Small tools that add up to a calm week" },
  { key: "columns", label: "Grid columns", type: "range", min: 2, max: 4, step: 1, default: 3 },
  { key: "interval", label: "Auto-advance (seconds, 0 = off)", type: "range", min: 0, max: 8, step: 1, default: 4 },
  { key: "tone", label: "Tone", type: "select", options: TONES, default: "light" },
  { key: "accent", label: "Accent", type: "color", default: "#3d5afe" },
];
export interface Options {
  variant: Variant;
  eyebrow: string;
  headline: string;
  columns: number;
  interval: number;
  tone: Tone;
  accent: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `${BASE_CSS}
.pb-fs .w{max-width:1120px;margin:0 auto;padding:clamp(28px,6vw,72px) clamp(16px,4vw,40px)}
.pb-fs h2{font-size:clamp(28px,4.4vw,56px);line-height:1;letter-spacing:-.03em;max-width:14em}
.pb-fs .head{margin-bottom:clamp(20px,4vw,44px)}
.pb-fs .g{display:grid;grid-template-columns:repeat(var(--cols,3),minmax(0,1fr));gap:14px}
@media (max-width:760px){.pb-fs .g{grid-template-columns:1fr}}
.pb-fs .fc{padding:22px;transition:transform .3s,box-shadow .3s,border-color .3s}
.pb-fs .fc:hover,.pb-fs .fc:focus-within{transform:translateY(-4px);box-shadow:0 18px 40px -22px rgba(20,20,40,.35);border-color:var(--ac)}
.pb-fs .ic{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;background:color-mix(in srgb,var(--ac) 14%,transparent);color:var(--ac);margin-bottom:16px}
.pb-fs .fc h3{font-size:18px;font-weight:600;letter-spacing:-.01em}.pb-fs .fc p{margin-top:.5em;font-size:14px;color:var(--muted)}
.pb-fs .bento{display:grid;grid-template-columns:repeat(6,1fr);grid-auto-rows:minmax(150px,auto);gap:14px}
.pb-fs .bento>*{padding:20px;overflow:hidden;position:relative}
.pb-fs .b1{grid-column:span 3;grid-row:span 2}.pb-fs .b2{grid-column:span 3}.pb-fs .b3{grid-column:span 2}.pb-fs .b4{grid-column:span 1}
@media (max-width:760px){.pb-fs .bento{grid-template-columns:1fr 1fr}.pb-fs .b1,.pb-fs .b2{grid-column:span 2}.pb-fs .b3{grid-column:span 2}.pb-fs .b4{grid-column:span 2}}
.pb-fs .bars{display:flex;align-items:flex-end;gap:8px;height:120px;margin-top:16px}.pb-fs .bars i{flex:1;background:var(--ac);border-radius:6px 6px 0 0;height:var(--h);transform-origin:bottom;animation:pb-fs-bar 1.2s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--k)*80ms)}
@keyframes pb-fs-bar{from{transform:scaleY(.05)}}
.pb-fs .tg{display:flex;justify-content:space-between;align-items:center;padding:9px 0;border-bottom:1px solid var(--line);font-size:13px}
.pb-fs .sw{width:34px;height:20px;border-radius:999px;background:var(--line);position:relative;border:0;cursor:pointer;transition:background .25s}.pb-fs .sw::after{content:"";position:absolute;left:3px;top:3px;width:14px;height:14px;border-radius:50%;background:#fff;transition:transform .25s}.pb-fs .sw[aria-checked="true"]{background:var(--ac)}.pb-fs .sw[aria-checked="true"]::after{transform:translateX(14px)}
.pb-fs .stack{display:flex;margin-top:14px}.pb-fs .stack i{width:34px;height:34px;border-radius:50%;border:3px solid var(--card);margin-left:-10px;background:hsl(var(--h) 60% 62%)}.pb-fs .stack i:first-child{margin-left:0}
.pb-fs .zig{display:grid;gap:clamp(28px,5vw,64px)}
.pb-fs .zr{display:grid;grid-template-columns:1fr 1fr;gap:clamp(18px,4vw,56px);align-items:center}
.pb-fs .zr:nth-child(even) .zt{order:2}
@media (max-width:760px){.pb-fs .zr{grid-template-columns:1fr}.pb-fs .zr:nth-child(even) .zt{order:0}}
.pb-fs .zr canvas{width:100%;aspect-ratio:4/3;border-radius:18px;display:block;box-shadow:0 20px 40px -24px rgba(20,20,40,.4)}
.pb-fs .zr h3{font-size:clamp(22px,3vw,34px);letter-spacing:-.02em;line-height:1.05;margin-top:.5em}
.pb-fs .vl{border-top:1px solid var(--line)}
.pb-fs .vi{border-bottom:1px solid var(--line);display:grid;grid-template-columns:clamp(44px,8vw,96px) 1fr;gap:12px;padding:clamp(14px,2.4vw,26px) 0;cursor:pointer;background:none;width:100%;text-align:left;color:inherit;border-left:0;border-right:0;border-top:0;font:inherit}
.pb-fs .vi .n{font-size:clamp(28px,5vw,56px);line-height:1;color:var(--muted);transition:color .3s}
.pb-fs .vi h3{font-size:clamp(18px,2.4vw,28px);letter-spacing:-.02em;font-weight:500}
.pb-fs .vi .d{display:grid;grid-template-rows:0fr;transition:grid-template-rows .4s cubic-bezier(.2,.8,.2,1)}.pb-fs .vi .d>p{overflow:hidden;color:var(--muted);font-size:14px;max-width:38em}
.pb-fs .vi[aria-expanded="true"] .d{grid-template-rows:1fr}.pb-fs .vi[aria-expanded="true"] .d>p{padding-top:.7em}.pb-fs .vi[aria-expanded="true"] .n{color:var(--ac)}
.pb-fs .tb{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.2fr);gap:clamp(16px,3vw,40px);align-items:stretch}
@media (max-width:760px){.pb-fs .tb{grid-template-columns:1fr}}
.pb-fs .tl{display:grid;gap:8px;align-content:start}
.pb-fs .tl button{text-align:left;border:1px solid var(--line);background:transparent;border-radius:14px;padding:14px 16px;color:inherit;cursor:pointer;font:inherit;position:relative;overflow:hidden;transition:background .25s,border-color .25s}
.pb-fs .tl button[aria-selected="true"]{background:var(--card);border-color:var(--fg)}
.pb-fs .tl button b{display:flex;gap:10px;align-items:center;font-weight:600}.pb-fs .tl button span{display:block;font-size:13px;color:var(--muted);margin-top:.3em}
.pb-fs .tl button[aria-selected="true"]::after{content:"";position:absolute;left:0;bottom:0;height:2px;width:100%;background:var(--ac);transform-origin:left;animation:pb-fs-pr var(--iv,4s) linear forwards}
.pb-fs .paused .tl button[aria-selected="true"]::after{animation-play-state:paused}
@keyframes pb-fs-pr{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.pb-fs .tp{border-radius:18px;overflow:hidden;min-height:240px;position:relative}.pb-fs .tp canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.pb-fs .car{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:14px;scrollbar-width:thin}
.pb-fs .car>article{flex:0 0 min(78%,320px);scroll-snap-align:start;overflow:hidden}
.pb-fs .car canvas{width:100%;aspect-ratio:4/3;display:block}
.pb-fs .car .ct{padding:16px}.pb-fs .car h3{font-size:17px}.pb-fs .car p{font-size:13px;color:var(--muted);margin-top:.4em}
.pb-fs .nav{display:flex;gap:8px;align-items:center;margin-top:10px}.pb-fs .nav .btn{padding:.7em .9em}
.pb-fs .dots{display:flex;gap:6px;margin-left:auto}.pb-fs .dots i{width:7px;height:7px;border-radius:50%;background:var(--line);transition:background .2s,transform .2s}.pb-fs .dots i.on{background:var(--ac);transform:scale(1.3)}
`;
const ITEMS = [
  ["layers", "Boards that fit the week", "Columns for what is next, doing and done, with a swipe to reorder on any device.", 401],
  ["bolt", "Quick capture", "Press one key anywhere to drop a thought into the right project without opening the app.", 402],
  ["shield", "Private by default", "Notes stay inside your workspace. Share a single page with one link, and revoke it later.", 403],
  ["chart", "A Friday summary", "See what moved, what slipped and why, written from the week's activity, not from memory.", 404],
  ["users", "Comments in context", "Ask a question on the exact line it is about. Answers stay attached to it.", 405],
  ["globe", "Works across time zones", "Due dates show in each person's local time, so nobody checks a converter first.", 406],
] as const;

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-section-features", css);
  let o: Options = { ...defaults, ...options };
  const root = sectionRoot(host, "Features", "pb-fs");
  rt.onDestroy(() => root.remove());
  let tab = 0;
  let open = 0;
  let hover = false;
  let timer = 0;
  const tog = [true, false, true];

  const head = () => `<div class="head rv"><p class="mono muted">${esc(o.eyebrow)}</p><h2 class="serif" style="margin-top:.5em">${esc(o.headline)}</h2></div>`;
  function body(): string {
    switch (o.variant) {
      case "grid":
        return `<div class="g" style="--cols:${o.columns}">${ITEMS.map((it, i) => `<article class="card fc rv" data-i="${i % 4}" tabindex="0"><div class="ic">${icon(it[0])}</div><h3>${it[1]}</h3><p>${it[2]}</p></article>`).join("")}</div>`;
      case "bento":
        return `<div class="bento"><article class="card b1 rv"><h3 style="font-size:18px">Weekly throughput</h3><p class="muted" style="font-size:13px;margin-top:.3em">Tasks closed, last 8 weeks (demo data)</p><div class="bars">${[40, 55, 35, 70, 62, 80, 74, 92].map((h, i) => `<i style="--h:${h}%;--k:${i}"></i>`).join("")}</div></article><article class="card b2 rv" data-i="1"><h3 style="font-size:18px">Notifications you control</h3>${["Daily digest", "Mentions only", "Weekend quiet"].map((t, i) => `<div class="tg"><span>${t}</span><button class="sw" role="switch" aria-checked="${tog[i]}" aria-label="${t}" data-s="${i}" type="button"></button></div>`).join("")}</article><article class="card b3 rv" data-i="2"><h3 style="font-size:18px">Works with your team</h3><div class="stack" aria-hidden="true">${[210, 30, 120, 300, 70].map((h) => `<i style="--h:${h}"></i>`).join("")}</div><p class="muted" style="font-size:13px;margin-top:12px">Invite anyone with a link.</p></article><article class="card b4 rv" data-i="3"><div class="ic">${icon("clock")}</div><h3 style="font-size:16px">Fast</h3><p class="muted" style="font-size:12px;margin-top:.3em">Opens in under a second.</p></article></div>`;
      case "zigzag":
        return `<div class="zig">${ITEMS.slice(0, 3).map((it, i) => `<div class="zr"><div class="zt rv"><p class="mono muted">0${i + 1}</p><h3 class="serif">${it[1]}</h3><p class="muted" style="margin-top:.8em;max-width:30em">${it[2]}</p><a class="btn ghost" style="margin-top:1.2em" href="#more">Learn more ${icon("arrow", 14)}</a></div><canvas class="rv" data-i="2" data-pic="${it[3]}:640:480"></canvas></div>`).join("")}</div>`;
      case "values":
        return `<div class="vl" role="list">${ITEMS.map((it, i) => `<button class="vi rv" role="listitem" type="button" aria-expanded="${i === open}" data-v="${i}"><span class="n serif">0${i + 1}</span><span><h3>${it[1]}</h3><span class="d"><p>${it[2]}</p></span></span></button>`).join("")}</div>`;
      case "tabs": {
        const it = ITEMS[tab];
        return `<div class="tb"><div class="tl" role="tablist" aria-label="Features">${ITEMS.slice(0, 4).map((x, i) => `<button role="tab" type="button" aria-selected="${i === tab}" data-t="${i}"><b>${icon(x[0], 18)}${x[1]}</b><span>${x[2]}</span></button>`).join("")}</div><div class="tp card" role="tabpanel"><canvas data-pic="${it[3]}:800:600"></canvas></div></div>`;
      }
      default:
        return `<div class="car" tabindex="0" aria-label="Product cards">${ITEMS.map((it) => `<article class="card"><canvas data-pic="${it[3]}:480:360"></canvas><div class="ct"><h3>${it[1]}</h3><p>${it[2]}</p></div></article>`).join("")}</div><div class="nav"><button class="btn ghost" data-n="-1" aria-label="Previous" type="button">${icon("arrow", 14).replace("<path", '<path transform="rotate(180 12 12)"')}</button><button class="btn ghost" data-n="1" aria-label="Next" type="button">${icon("arrow", 14)}</button><span class="dots" aria-hidden="true">${ITEMS.map((_, i) => `<i class="${i === 0 ? "on" : ""}"></i>`).join("")}</span></div>`;
    }
  }
  function stop() {
    clearInterval(timer);
    timer = 0;
  }
  function build() {
    applyTone(root, o.tone, o.accent);
    root.style.setProperty("--iv", `${o.interval || 4}s`);
    root.innerHTML = `<div class="w">${head()}${body()}</div>`;
    fillPics(root);
    reveal(rt, root);
    stop();
    root.classList.toggle("paused", hover);
    root.querySelectorAll<HTMLElement>("[data-s]").forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.s);
        tog[i] = !tog[i];
        b.setAttribute("aria-checked", String(tog[i]));
      };
    });
    root.querySelectorAll<HTMLElement>("[data-v]").forEach((b) => {
      const set = () => {
        open = Number(b.dataset.v);
        root.querySelectorAll<HTMLElement>("[data-v]").forEach((x) => x.setAttribute("aria-expanded", String(x === b)));
      };
      b.onclick = set;
      b.onmouseenter = set;
    });
    if (o.variant === "tabs") {
      root.querySelectorAll<HTMLElement>("[data-t]").forEach((b) => {
        b.onclick = () => {
          tab = Number(b.dataset.t);
          build();
        };
      });
      const w = root.querySelector<HTMLElement>(".tb")!;
      const pause = () => {
        hover = true;
        root.classList.add("paused");
      };
      const resume = () => {
        hover = false;
        root.classList.remove("paused");
      };
      w.addEventListener("mouseenter", pause);
      w.addEventListener("focusin", pause);
      w.addEventListener("mouseleave", resume);
      w.addEventListener("focusout", resume);
      if (o.interval > 0 && !rt.reduced) {
        let acc = 0;
        timer = window.setInterval(() => {
          if (hover) return;
          acc += 0.25;
          if (acc >= o.interval) {
            acc = 0;
            tab = (tab + 1) % 4;
            build();
          }
        }, 250);
      }
    }
    if (o.variant === "showcase") {
      const car = root.querySelector<HTMLElement>(".car")!;
      const dots = [...root.querySelectorAll<HTMLElement>(".dots i")];
      const upd = () => {
        const w = (car.firstElementChild as HTMLElement).offsetWidth + 14;
        const i = Math.round(car.scrollLeft / w);
        dots.forEach((d, k) => d.classList.toggle("on", k === i));
      };
      car.addEventListener("scroll", upd, { passive: true });
      root.querySelectorAll<HTMLElement>("[data-n]").forEach((b) => {
        b.onclick = () => car.scrollBy({ left: Number(b.dataset.n) * ((car.firstElementChild as HTMLElement).offsetWidth + 14), behavior: rt.reduced ? "auto" : "smooth" });
      });
    }
  }
  build();
  rt.onDestroy(stop);

  return rt.handle<Options>({
    update(n) {
      const v = o.variant;
      o = { ...o, ...n };
      if (o.variant !== v) {
        tab = 0;
        open = 0;
      }
      build();
    },
    replay() {
      tab = 0;
      open = 0;
      root.scrollTop = 0;
      build();
    },
  });
}
