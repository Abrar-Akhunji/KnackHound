/**
 * Dynamic colour-theme transition (DOM, clip-path + CSS variables).
 * Each slide owns a palette. Changing slide grows the next background out of the button you pressed (or wipes /
 * fades it in) while the text, buttons and artwork animate to the new ink and accent colours.
 */
import { clamp, createRuntime, defaultsOf, ease, type Handle, type ParamDef } from "../_lib/runtime";

export const params: ParamDef[] = [
  { key: "mode", label: "Transition", type: "select", options: ["circle", "wipe", "fade"], default: "circle" },
  { key: "set", label: "Palette set", type: "select", options: ["warm", "cool", "neon", "mono"], default: "warm" },
  { key: "duration", label: "Duration (s)", type: "range", min: 0.3, max: 2, step: 0.05, default: 0.9 },
  { key: "autoplay", label: "Autoplay", type: "bool", default: true },
  { key: "interval", label: "Seconds per slide", type: "range", min: 1.5, max: 8, step: 0.5, default: 3 },
  { key: "brand", label: "Brand name", type: "text", default: "Paletta" },
];
export interface Options {
  mode: "circle" | "wipe" | "fade";
  set: "warm" | "cool" | "neon" | "mono";
  duration: number;
  autoplay: boolean;
  interval: number;
  brand: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `
.pb-ct{position:absolute;inset:0;overflow:hidden;font-family:"Geist",system-ui,sans-serif;background:var(--bg);color:var(--ink);outline:none}
.pb-ct .bg{position:absolute;inset:0;pointer-events:none}
.pb-ct .top{position:absolute;left:5%;right:5%;top:5%;display:flex;justify-content:space-between;align-items:center;z-index:3;font:500 11px/1 "Geist Mono",monospace;letter-spacing:.12em;text-transform:uppercase}
.pb-ct .main{position:absolute;inset:0;z-index:2;display:grid;place-items:center;text-align:center;padding:12% 6% 14%}
.pb-ct h2{margin:0;font:400 clamp(40px,11vw,150px)/.9 "Instrument Serif",Georgia,serif;letter-spacing:-.03em}
.pb-ct p{margin:.8em 0 0;font:400 clamp(12px,1.6vw,17px)/1.4 "Geist",sans-serif;opacity:.8}
.pb-ct .blob{position:absolute;z-index:1;right:-6%;bottom:-18%;width:48%;aspect-ratio:1;border-radius:46% 54% 58% 42%/48% 44% 56% 52%;background:var(--ac);transition:none}
.pb-ct .nav{position:absolute;z-index:4;left:50%;bottom:5%;transform:translateX(-50%);display:flex;gap:8px;align-items:center}
.pb-ct .nav button{border:1.5px solid var(--ink);background:transparent;color:var(--ink);width:34px;height:34px;border-radius:50%;cursor:pointer;display:grid;place-items:center;padding:0}
.pb-ct .nav button svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.pb-ct .nav i{width:7px;height:7px;border-radius:50%;background:var(--ink);opacity:.25}
.pb-ct .nav i.on{opacity:1;background:var(--ac)}
`;
const SETS = {
  warm: [["#f4e9d8", "#2b1d16", "#e2572b"], ["#e2572b", "#fff3e0", "#2b1d16"], ["#2b1d16", "#f4e9d8", "#f2b134"], ["#f2b134", "#2b1d16", "#e2572b"]],
  cool: [["#e8f0f6", "#10222f", "#2d7fd1"], ["#10222f", "#e8f0f6", "#4fd1c5"], ["#2d7fd1", "#f2f8ff", "#10222f"], ["#4fd1c5", "#10222f", "#2d7fd1"]],
  neon: [["#0b0b12", "#f4f4ff", "#ff2e93"], ["#ff2e93", "#0b0b12", "#d6ff3f"], ["#d6ff3f", "#0b0b12", "#6a3bff"], ["#6a3bff", "#f4f4ff", "#d6ff3f"]],
  mono: [["#f2f2f0", "#111111", "#111111"], ["#111111", "#f2f2f0", "#f2f2f0"], ["#d9d9d4", "#111111", "#6d6d68"], ["#6d6d68", "#f2f2f0", "#111111"]],
} as const;
const COPY = [
  ["Everything, in colour", "A theme is a sentence in light. Change one word and the whole room feels different."],
  ["Contrast on purpose", "Each palette is checked for text contrast before it is allowed on stage."],
  ["One system", "Backgrounds, ink and accents move together so nothing is ever left behind."],
  ["Ready to ship", "Variables in, variables out: your own CSS can read every colour mid-flight."],
];

const parse = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mixHex = (a: string, b: string, k: number) => {
  const x = parse(a);
  const y = parse(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(",")})`;
};

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-color-theme", css);
  let o: Options = { ...defaults, ...options };
  const root = host.ownerDocument.createElement("div");
  root.className = "pb-ct";
  root.tabIndex = 0;
  root.setAttribute("role", "region");
  root.setAttribute("aria-roledescription", "carousel");
  root.setAttribute("aria-label", "Slides that change the page colour theme");
  root.innerHTML = `<div class="bg"></div><div class="blob" aria-hidden="true"></div><div class="top"><span class="brand"></span><span class="count"></span></div><div class="main"><div><h2></h2><p></p></div></div><div class="nav"><button type="button" aria-label="Previous slide"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5"/></svg></button><span class="dots"></span><button type="button" aria-label="Next slide"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg></button></div>`;
  host.appendChild(root);
  rt.onDestroy(() => root.remove());
  const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const bg = q(".bg");
  const h2 = q("h2");
  const p = q("p");
  const dots = q(".dots");
  let cur = 0;
  let from = 0;
  let k = 1; // 0..1 progress of the running transition
  let origin = { x: 0.5, y: 0.9 };
  let wait = 0;
  let dir = 1;
  const pal = () => SETS[o.set];

  const setVars = (bgc: string, ink: string, ac: string) => {
    root.style.setProperty("--bg", bgc);
    root.style.setProperty("--ink", ink);
    root.style.setProperty("--ac", ac);
  };
  function text() {
    q(".brand").textContent = o.brand;
    q(".count").textContent = `${String(cur + 1).padStart(2, "0")} / ${String(pal().length).padStart(2, "0")}`;
    h2.textContent = COPY[cur % COPY.length][0];
    p.textContent = COPY[cur % COPY.length][1];
    dots.innerHTML = pal().map((_, i) => `<i class="${i === cur ? "on" : ""}"></i>`).join("");
    dots.setAttribute("style", "display:inline-flex;gap:6px;margin:0 6px");
  }
  function go(to: number, ox = 0.5, oy = 0.9) {
    const n = pal().length;
    const next = ((to % n) + n) % n;
    if (next === cur && k >= 1) return;
    dir = to >= cur ? 1 : -1;
    from = cur;
    cur = next;
    origin = { x: ox, y: oy };
    k = rt.reduced ? 1 : 0;
    wait = 0;
    text();
    rt.invalidate();
  }
  const btn = (sel: string, step: number) =>
    q(sel).addEventListener("click", (e) => {
      const b = root.getBoundingClientRect();
      go(cur + step, ((e as MouseEvent).clientX - b.left) / b.width, ((e as MouseEvent).clientY - b.top) / b.height);
    });
  btn("button[aria-label='Next slide']", 1);
  btn("button[aria-label='Previous slide']", -1);
  rt.on<KeyboardEvent>(root, "keydown", (e) => {
    if (e.key === "ArrowRight") go(cur + 1);
    if (e.key === "ArrowLeft") go(cur - 1);
  });
  text();
  setVars(...(pal()[0] as unknown as [string, string, string]));

  rt.raf((_t, dt) => {
    wait += dt;
    if (o.autoplay && !rt.reduced && k >= 1 && wait > o.interval) go(cur + 1);
    if (k < 1) k = Math.min(1, k + dt / o.duration);
    const e = ease.inOut(clamp(k));
    const A = pal()[from];
    const B = pal()[cur];
    // the new background sits on its own layer and is revealed by clip-path; ink and accent blend directly
    bg.style.background = B[0];
    if (k >= 1) bg.style.clipPath = "none";
    else if (o.mode === "circle") bg.style.clipPath = `circle(${(e * 150).toFixed(2)}% at ${(origin.x * 100).toFixed(1)}% ${(origin.y * 100).toFixed(1)}%)`;
    else if (o.mode === "wipe") bg.style.clipPath = dir > 0 ? `inset(0 ${((1 - e) * 100).toFixed(2)}% 0 0)` : `inset(0 0 0 ${((1 - e) * 100).toFixed(2)}%)`;
    else bg.style.clipPath = "none";
    bg.style.opacity = o.mode === "fade" ? String(e) : "1";
    const ink = mixHex(A[1], B[1], e);
    const ac = mixHex(A[2], B[2], e);
    setVars(A[0], ink, ac); // the page behind the reveal stays on the previous colour until it is covered
    if (k >= 1) setVars(B[0], B[1], B[2]);
  });

  return rt.handle<Options>({
    update(n) {
      o = { ...o, ...n };
      cur = Math.min(cur, pal().length - 1);
      from = cur;
      k = 1;
      const c = pal()[cur];
      setVars(c[0], c[1], c[2]);
      text();
    },
    replay() {
      go(0);
    },
  });
}
