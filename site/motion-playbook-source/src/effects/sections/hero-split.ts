/**
 * Split hero (variants: home, product, blog) for an invented product called Fieldnote.
 *  home    - copy on the left, a floating product-UI mock on the right with a live counter
 *  product - centred headline over a browser frame whose screen tabs auto-rotate (pause on hover or focus)
 *  blog    - a featured story with a generated cover, category chips that filter a "latest" list, and a search box
 * Pure HTML and CSS plus a little state. Nothing is sent anywhere; every name and number is demo content.
 */
import { createRuntime, defaultsOf, type Handle, type ParamDef } from "../_lib/runtime";
import { applyTone, BASE_CSS, esc, fillPics, icon, reveal, sectionRoot, TONES, type Tone } from "../_lib/section";

type Variant = "home" | "product" | "blog";
const HEADS: Record<Variant, string> = {
  home: "Plan the week. Keep the notes. Ship on Friday.",
  product: "Everything your week needs, in one view.",
  blog: "How a four-person team cut its meetings in half",
};
const SUBS: Record<Variant, string> = {
  home: "One calm workspace for tasks, notes and decisions, so a small team never loses the thread.",
  product: "Plan, track and report from the same screen, with nothing to configure first.",
  blog: "Six changes, one shared note and a very short Monday: what we learned running it for a quarter.",
};
export const params: ParamDef[] = [
  { key: "variant", label: "Variant", type: "select", options: ["home", "product", "blog"], default: "home" },
  { key: "brand", label: "Brand name", type: "text", default: "Fieldnote" },
  { key: "headline", label: "Headline", type: "text", default: "Plan the week. Keep the notes. Ship on Friday." },
  { key: "sub", label: "Sub-headline", type: "text", default: "One calm workspace for tasks, notes and decisions, so a small team never loses the thread." },
  { key: "rotate", label: "Tab rotation (seconds)", type: "range", min: 2, max: 8, step: 0.5, default: 4 },
  { key: "tone", label: "Tone", type: "select", options: TONES, default: "light" },
  { key: "accent", label: "Accent", type: "color", default: "#3d5afe" },
];
export interface Options {
  variant: Variant;
  brand: string;
  headline: string;
  sub: string;
  rotate: number;
  tone: Tone;
  accent: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `${BASE_CSS}
.pb-hs .w{max-width:1120px;margin:0 auto;padding:clamp(24px,5vw,64px) clamp(16px,4vw,40px)}
.pb-hs h1{font-size:clamp(32px,5.4vw,68px);line-height:1;letter-spacing:-.03em}
.pb-hs .badge{display:inline-flex;gap:.6em;align-items:center;border:1px solid var(--line);border-radius:999px;padding:.4em .9em .4em .5em;font-size:12px;background:var(--card)}
.pb-hs .badge b{background:var(--ac);color:var(--on-ac);border-radius:999px;padding:.2em .6em;font-weight:600;font-size:10px;letter-spacing:.06em}
.pb-hs .cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:clamp(20px,4vw,56px);align-items:center}
@media (max-width:760px){.pb-hs .cols{grid-template-columns:1fr}}
.pb-hs .sub{font-size:clamp(14px,1.5vw,18px);max-width:34em;margin-top:1.1em}
.pb-hs .row{display:flex;flex-wrap:wrap;gap:10px;margin-top:1.6em}
.pb-hs .trust{display:flex;align-items:center;gap:10px;margin-top:1.8em;font-size:13px}
.pb-hs .av{display:flex}.pb-hs .av i{width:26px;height:26px;border-radius:50%;border:2px solid var(--bg);margin-left:-8px;background:hsl(var(--h) 60% 62%)}.pb-hs .av i:first-child{margin-left:0}
.pb-hs .mock{position:relative;border:1px solid var(--line);border-radius:18px;background:var(--card);box-shadow:0 30px 60px -24px rgba(20,20,40,.28);overflow:hidden}
.pb-hs .bar{display:flex;gap:6px;padding:10px 14px;border-bottom:1px solid var(--line)}.pb-hs .bar i{width:9px;height:9px;border-radius:50%;background:var(--line)}
.pb-hs .board{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:14px}
.pb-hs .col h4{font:500 10px/1 "Geist Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);margin-bottom:8px}
.pb-hs .tk{border:1px solid var(--line);border-radius:10px;padding:10px;font-size:12px;background:var(--bg);margin-bottom:8px;animation:pb-hs-fl 6s ease-in-out infinite;animation-delay:calc(var(--d,0)*-1s)}
.pb-hs .tk i{display:block;height:4px;border-radius:3px;background:var(--line);margin-top:8px;overflow:hidden}.pb-hs .tk i::after{content:"";display:block;height:100%;width:var(--w,50%);background:var(--ac)}
@keyframes pb-hs-fl{50%{transform:translateY(-4px)}}
.pb-hs .chipf{position:absolute;right:14px;bottom:14px;background:var(--fg);color:var(--bg);border-radius:999px;padding:.55em 1em;font-size:12px;display:flex;gap:.6em;align-items:center;box-shadow:0 10px 24px rgba(0,0,0,.25)}
.pb-hs .tabs{display:inline-flex;gap:4px;border:1px solid var(--line);border-radius:999px;padding:4px;margin:1.6em 0 1.2em;background:var(--card)}
.pb-hs .tabs button{border:0;background:none;color:inherit;padding:.6em 1.2em;border-radius:999px;cursor:pointer;font:500 13px/1 "Geist",sans-serif;position:relative;overflow:hidden}
.pb-hs .tabs button[aria-selected="true"]{background:var(--fg);color:var(--bg)}
.pb-hs .tabs button[aria-selected="true"]::after{content:"";position:absolute;left:0;bottom:0;height:2px;width:100%;background:var(--ac);transform-origin:left;animation:pb-hs-prog var(--rot,4s) linear forwards}
.pb-hs .paused .tabs button[aria-selected="true"]::after{animation-play-state:paused}
@keyframes pb-hs-prog{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.pb-hs .scr{padding:clamp(14px,3vw,28px);min-height:230px;display:grid;grid-template-columns:1.2fr 1fr;gap:16px;align-items:center}
@media (max-width:620px){.pb-hs .scr{grid-template-columns:1fr}}
.pb-hs .scr h3{font-size:clamp(18px,2.4vw,28px);letter-spacing:-.02em;line-height:1.1}
.pb-hs .scr canvas{width:100%;aspect-ratio:4/3;border-radius:12px;display:block}
.pb-hs .lede{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:clamp(16px,3vw,36px)}
@media (max-width:760px){.pb-hs .lede{grid-template-columns:1fr}}
.pb-hs .cover{text-decoration:none;position:relative;border-radius:20px;overflow:hidden;min-height:260px;display:flex;align-items:flex-end;color:#fff}
.pb-hs .cover canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.pb-hs .cover::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 30%,rgba(0,0,0,.7))}
.pb-hs .cover div{position:relative;z-index:1;padding:clamp(16px,3vw,32px)}
.pb-hs .cover h1{font-size:clamp(24px,3.4vw,44px)}
.pb-hs .list{display:grid;gap:0;align-content:start}
.pb-hs .list a{display:grid;grid-template-columns:64px 1fr;gap:12px;padding:12px 0;border-top:1px solid var(--line);text-decoration:none}
.pb-hs .list canvas{width:64px;height:64px;border-radius:10px;object-fit:cover}
.pb-hs .list h4{font-size:15px;font-weight:500;line-height:1.25}
.pb-hs .search{position:relative}.pb-hs .search svg{position:absolute;left:12px;top:50%;transform:translateY(-50%);opacity:.6}.pb-hs .search input{padding-left:38px}
`;
const TABS = [
  ["Plan", "Turn a messy week into a short, ordered list.", 311],
  ["Track", "See who is waiting on whom, without a status meeting.", 322],
  ["Report", "A Friday summary that writes itself from what moved.", 333],
] as const;
const COLS = [
  ["Next", [["Draft launch note", 70], ["Review pricing page", 30]]],
  ["Doing", [["Interview synthesis", 55], ["Fix onboarding copy", 80]]],
  ["Done", [["Weekly planning", 100], ["Ship v2.4", 100]]],
] as const;
const POSTS = [
  ["Notes", "How a four-person team cut its meetings in half", 341],
  ["Guides", "A one-page template for decisions that stick", 342],
  ["Product", "What changed in the March release", 343],
  ["Notes", "Why we stopped writing long status updates", 344],
] as const;

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-section-hero-split", css);
  let o: Options = { ...defaults, ...options };
  if (options.variant) {
    if (options.headline === undefined) o.headline = HEADS[options.variant];
    if (options.sub === undefined) o.sub = SUBS[options.variant];
  }
  const root = sectionRoot(host, "Hero", "pb-hs");
  rt.onDestroy(() => root.remove());
  let tab = 0;
  let cat = "All";
  let hover = false;
  let timer = 0;

  function homeHTML() {
    return `<div class="w"><div class="cols"><div class="rv"><span class="badge"><b>NEW</b>${esc(o.brand)} 2.4 is out</span><h1 style="margin-top:.5em">${esc(o.headline)}</h1><p class="sub muted">${esc(o.sub)}</p><div class="row"><a class="btn acc" href="#start">Start free ${icon("arrow", 16)}</a><a class="btn ghost" href="#tour">Watch the tour</a></div><div class="trust"><span class="av" aria-hidden="true">${[200, 20, 140, 280].map((h) => `<i style="--h:${h}"></i>`).join("")}</span><span class="muted"><b class="cnt" style="color:var(--fg)">0</b> teams plan their week here</span></div></div><div class="rv" data-i="2"><div class="mock"><div class="bar" aria-hidden="true"><i></i><i></i><i></i></div><div class="board">${COLS.map((c, ci) => `<div class="col"><h4>${c[0]}</h4>${c[1].map((t, ti) => `<div class="tk" style="--d:${ci + ti * 2};--w:${t[1]}%">${t[0]}<i></i></div>`).join("")}</div>`).join("")}</div><div class="chipf"><span aria-hidden="true">${icon("check", 14)}</span>Synced just now</div></div></div></div></div>`;
  }
  function productHTML() {
    const t = TABS[tab];
    return `<div class="w" style="text-align:center"><div class="rv"><span class="badge"><b>PRODUCT</b>Everything in one view</span><h1 style="margin:.5em auto 0;max-width:15em">${esc(o.headline)}</h1><p class="sub muted" style="margin-left:auto;margin-right:auto">${esc(o.sub)}</p><div class="tabs" role="tablist" aria-label="Product views">${TABS.map((x, i) => `<button type="button" role="tab" aria-selected="${i === tab}" data-t="${i}">${x[0]}</button>`).join("")}</div></div><div class="mock rv" data-i="2" style="text-align:left"><div class="bar" aria-hidden="true"><i></i><i></i><i></i></div><div class="scr" role="tabpanel"><div><p class="mono muted">${t[0]}</p><h3 class="serif" style="margin-top:.6em">${esc(t[1])}</h3><p class="muted" style="margin-top:.8em;font-size:14px">Demo screen ${tab + 1} of ${TABS.length}. The tabs rotate by themselves and stop while you hover or focus them.</p></div><canvas data-pic="${t[2]}:480:360"></canvas></div></div></div>`;
  }
  function blogHTML() {
    const cats = ["All", "Notes", "Guides", "Product"];
    const items = POSTS.filter((p) => cat === "All" || p[0] === cat);
    return `<div class="w"><div class="rv" style="display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center;margin-bottom:22px"><div class="mono muted">${esc(o.brand)} journal</div><div class="search" style="flex:0 1 260px"><span>${icon("search", 16)}</span><input type="search" placeholder="Search the journal" aria-label="Search the journal"></div></div><div class="lede"><a class="cover rv" href="#story"><canvas data-pic="351:900:600"></canvas><div><span class="chip" style="color:#fff;border-color:rgba(255,255,255,.5)">Featured · 6 min</span><h1 class="serif" style="margin-top:.5em">${esc(o.headline)}</h1><p style="margin-top:.8em;font-size:14px;opacity:.85">${esc(o.sub)}</p></div></a><div class="rv" data-i="2"><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px" role="group" aria-label="Filter by category">${cats.map((c) => `<button class="chip" type="button" aria-pressed="${c === cat}" data-c="${c}">${c}</button>`).join("")}</div><div class="list">${items.map((p) => `<a href="#post"><canvas data-pic="${p[2]}:128:128"></canvas><div><span class="mono muted">${p[0]}</span><h4 style="margin-top:.4em">${esc(p[1])}</h4></div></a>`).join("") || `<p class="muted" style="padding:16px 0">No posts in this category yet.</p>`}</div></div></div></div>`;
  }

  function stopTimer() {
    clearInterval(timer);
    timer = 0;
  }
  function build() {
    applyTone(root, o.tone, o.accent);
    root.style.setProperty("--rot", `${o.rotate}s`);
    root.innerHTML = o.variant === "home" ? homeHTML() : o.variant === "product" ? productHTML() : blogHTML();
    fillPics(root);
    reveal(rt, root);
    stopTimer();
    if (o.variant === "home") {
      const el = root.querySelector<HTMLElement>(".cnt");
      if (el) {
        const to = 2418;
        if (rt.reduced) el.textContent = to.toLocaleString("en");
        else {
          const t0 = performance.now();
          const step = () => {
            const k = Math.min(1, (performance.now() - t0) / 1400);
            el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))).toLocaleString("en");
            if (k < 1 && el.isConnected) requestAnimationFrame(step);
          };
          step();
        }
      }
    }
    if (o.variant === "product") {
      root.classList.toggle("paused", hover);
      root.querySelectorAll<HTMLButtonElement>(".tabs button").forEach((b) => {
        b.onclick = () => {
          tab = Number(b.dataset.t);
          build();
        };
      });
      const m = root.querySelector<HTMLElement>(".w")!;
      const pause = () => {
        hover = true;
        root.classList.add("paused");
      };
      const resume = () => {
        hover = false;
        root.classList.remove("paused");
      };
      m.addEventListener("mouseenter", pause);
      m.addEventListener("focusin", pause);
      m.addEventListener("mouseleave", resume);
      m.addEventListener("focusout", resume);
      if (!rt.reduced) {
        let acc = 0;
        timer = window.setInterval(() => {
          if (hover) return;
          acc += 0.25;
          if (acc >= o.rotate) {
            acc = 0;
            tab = (tab + 1) % TABS.length;
            const tmp = hover;
            build();
            hover = tmp;
          }
        }, 250);
      }
    }
    if (o.variant === "blog") {
      root.querySelectorAll<HTMLElement>("[data-c]").forEach((b) => {
        b.onclick = () => {
          cat = b.dataset.c!;
          build();
        };
      });
    }
  }
  build();
  rt.onDestroy(stopTimer);

  return rt.handle<Options>({
    update(n) {
      const v = o.variant;
      o = { ...o, ...n };
      if (o.variant !== v) {
        tab = 0;
        cat = "All";
        if (n.headline === undefined && o.headline === HEADS[v]) o.headline = HEADS[o.variant];
        if (n.sub === undefined && o.sub === SUBS[v]) o.sub = SUBS[o.variant];
      }
      build();
    },
    replay() {
      tab = 0;
      cat = "All";
      root.scrollTop = 0;
      build();
    },
  });
}
