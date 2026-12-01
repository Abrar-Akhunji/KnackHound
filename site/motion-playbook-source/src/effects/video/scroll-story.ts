/**
 * Scroll-driven storytelling (DOM, pinned stage).
 * A pinned stage walks through chapters as you scroll: the picture wipes up into place with a slow push-in, the
 * chapter text rises and fades, the page colour blends to the next chapter's colour and a progress rail follows.
 */
import { clamp, createRuntime, defaultsOf, type Handle, type ParamDef } from "../_lib/runtime";
import { pinnedStage } from "../_lib/scroll";
import { photo } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "chapters", label: "Chapters", type: "range", min: 3, max: 6, step: 1, default: 4 },
  { key: "length", label: "Scroll length (screens)", type: "range", min: 3, max: 12, step: 1, default: 6 },
  { key: "layout", label: "Layout", type: "select", options: ["split", "centered"], default: "split" },
  { key: "push", label: "Picture push-in", type: "range", min: 0, max: 0.4, step: 0.01, default: 0.14 },
  { key: "tone", label: "Palette", type: "select", options: ["paper", "dusk", "bold"], default: "paper" },
];
export interface Options {
  chapters: number;
  length: number;
  layout: "split" | "centered";
  push: number;
  tone: "paper" | "dusk" | "bold";
}
export const defaults = defaultsOf<Options>(params);
export const css = `
.pb-ss{position:absolute;inset:0;overflow:hidden;font-family:"Geist",system-ui,sans-serif;color:var(--ink)}
.pb-ss .rail{position:absolute;left:4%;top:50%;transform:translateY(-50%);display:grid;gap:10px;z-index:5}
.pb-ss .rail i{display:block;width:3px;height:26px;border-radius:2px;background:var(--ink);opacity:.18;transition:opacity .3s,height .3s}
.pb-ss .rail i.on{opacity:1;height:44px}
.pb-ss .ch{position:absolute;inset:0;display:grid;align-items:center;padding:0 8% 0 11%;box-sizing:border-box;gap:5%;grid-template-columns:1fr 1.1fr;will-change:opacity}
.pb-ss.centered .ch{grid-template-columns:1fr;justify-items:center;text-align:center;padding:0 8%}
.pb-ss .tx{will-change:transform,opacity;max-width:26em}
.pb-ss .no{font:400 clamp(60px,12vw,170px)/.8 "Instrument Serif",Georgia,serif;opacity:.14;letter-spacing:-.04em}
.pb-ss h3{margin:.1em 0 .35em;font:400 clamp(28px,5.2vw,64px)/.98 "Instrument Serif",Georgia,serif;letter-spacing:-.02em}
.pb-ss p{margin:0;font:400 clamp(12px,1.5vw,16px)/1.55 "Geist",sans-serif;opacity:.8}
.pb-ss .pic{position:relative;width:100%;aspect-ratio:4/3;max-height:78%;overflow:hidden;border-radius:14px;will-change:clip-path;box-shadow:0 24px 60px rgba(0,0,0,.25)}
.pb-ss.centered .pic{position:absolute;inset:0;max-height:none;aspect-ratio:auto;border-radius:0;box-shadow:none;opacity:.35;z-index:0}
.pb-ss.centered .tx{position:relative;z-index:1}
.pb-ss .pic canvas{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:cover;will-change:transform}
`;
const TONES = {
  paper: [["#f3efe4", "#16150f"], ["#e7efe3", "#16150f"], ["#f1e3d6", "#16150f"], ["#e3e8f1", "#16150f"], ["#efe6f1", "#16150f"], ["#f3efe4", "#16150f"]],
  dusk: [["#1b2030", "#f1eee6"], ["#2a2140", "#f1eee6"], ["#3a2236", "#f1eee6"], ["#1d3140", "#f1eee6"], ["#302a22", "#f1eee6"], ["#1b2030", "#f1eee6"]],
  bold: [["#ffd84d", "#16150f"], ["#ff5a36", "#16150f"], ["#16150f", "#ffd84d"], ["#2f6bff", "#f6f4ee"], ["#19b36b", "#16150f"], ["#ffd84d", "#16150f"]],
} as const;
const STORY = [
  ["The first light", "Every project starts with looking. We spent a week watching how people actually used the space."],
  ["A rough shape", "Cardboard, tape and pencil. The fastest way to find out what is wrong is to make it wrong quickly."],
  ["The long middle", "Most of the work is invisible: edges, joins, small decisions that never get noticed when they are right."],
  ["Making it kind", "A good detail reduces effort. We removed steps until the remaining ones felt obvious."],
  ["Out in the world", "Launch is a beginning. We stayed, measured, listened and changed what did not hold up."],
  ["What we kept", "Fewer things, made better, and a way of working that is easy to hand on."],
];
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, k: number) => {
  const x = hex(a);
  const y = hex(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(",")})`;
};

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-scroll-story", css);
  let o: Options = { ...defaults, ...options };
  let prog = 0;
  const popt = { lengthVh: o.length, autoplay: true, speed: 0.9 };
  const pin = pinnedStage(rt, host, popt, (p) => (prog = p));
  const root = host.ownerDocument.createElement("div");
  root.className = "pb-ss";
  pin.stage.appendChild(root);
  const rail = host.ownerDocument.createElement("div");
  rail.className = "rail";
  rail.setAttribute("aria-hidden", "true");
  let chs: { el: HTMLElement; tx: HTMLElement; pic: HTMLElement; cv: HTMLCanvasElement }[] = [];

  function build() {
    root.replaceChildren(rail);
    root.className = `pb-ss ${o.layout}`;
    rail.replaceChildren();
    chs = Array.from({ length: o.chapters }, (_, i) => {
      const el = host.ownerDocument.createElement("section");
      el.className = "ch";
      el.setAttribute("aria-label", `Chapter ${i + 1}: ${STORY[i % STORY.length][0]}`);
      el.innerHTML = `<div class="tx"><div class="no">${String(i + 1).padStart(2, "0")}</div><h3>${STORY[i % STORY.length][0]}</h3><p>${STORY[i % STORY.length][1]}</p></div><div class="pic"><canvas width="640" height="480"></canvas></div>`;
      const cv = el.querySelector("canvas")!;
      cv.getContext("2d")!.drawImage(photo(i * 9 + 130, 640, 480), 0, 0);
      rail.appendChild(host.ownerDocument.createElement("i"));
      root.appendChild(el);
      return { el, tx: el.querySelector<HTMLElement>(".tx")!, pic: el.querySelector<HTMLElement>(".pic")!, cv };
    });
  }
  build();

  rt.raf(() => {
    const N = chs.length;
    const c = clamp(prog) * (N - 1); // 0 .. N-1, integer = chapter fully in
    const T = TONES[o.tone];
    const i0 = Math.min(N - 2, Math.floor(c));
    const f = c - i0;
    root.style.background = mix(T[i0][0], T[i0 + 1][0], f);
    root.style.setProperty("--ink", mix(T[i0][1], T[i0 + 1][1], f));
    chs.forEach((ch, i) => {
      const t = c - i; // negative: coming, positive: leaving
      const vis = clamp(1 - Math.abs(t) * 1.7);
      ch.el.style.opacity = String(vis);
      ch.el.style.visibility = vis <= 0.001 ? "hidden" : "visible";
      ch.el.style.pointerEvents = Math.abs(t) < 0.5 ? "auto" : "none";
      ch.tx.style.transform = `translate3d(0,${(-t * 70).toFixed(1)}px,0)`;
      ch.tx.style.opacity = String(clamp(1 - Math.abs(t) * 2.2));
      const top = t > 0 ? clamp(t * 1.3) * 100 : 0;
      const bot = t < 0 ? clamp(-t * 1.3) * 100 : 0;
      ch.pic.style.clipPath = o.layout === "centered" ? "none" : `inset(${top.toFixed(1)}% 0 ${bot.toFixed(1)}% 0 round 14px)`;
      ch.cv.style.transform = `scale(${(1 + o.push * (1 - clamp(Math.abs(t)))).toFixed(4)}) translate3d(0,${(t * -6).toFixed(2)}%,0)`;
    });
    [...rail.children].forEach((r, i) => r.classList.toggle("on", Math.round(c) === i));
  });

  return rt.handle<Options>({
    update(n) {
      const rebuild = n.chapters !== undefined || n.layout !== undefined;
      o = { ...o, ...n };
      popt.lengthVh = o.length;
      if (rebuild) build();
    },
    replay() {
      host.ownerDocument.defaultView?.scrollTo({ top: 0 });
    },
  });
}
