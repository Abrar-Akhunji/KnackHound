/**
 * Website-section kit: theme variables, base styles, scroll-reveal and tiny DOM helpers shared by the
 * `sections/*` components. Copy this file next to any section that imports it. It has no dependencies
 * (it uses ./runtime for cleanup and ./art for generated pictures).
 */
import { clamp, type Runtime } from "./runtime";
import { photo } from "./art";

export type Tone = "light" | "sand" | "dark" | "ink";
export const TONES: readonly Tone[] = ["light", "sand", "dark", "ink"];

const T: Record<Tone, { bg: string; fg: string; muted: string; line: string; card: string }> = {
  light: { bg: "#f6f3ec", fg: "#16150f", muted: "#6c675b", line: "rgba(22,21,15,.14)", card: "#fffdf8" },
  sand: { bg: "#e8dec8", fg: "#2a2418", muted: "#6f6551", line: "rgba(42,36,24,.18)", card: "#f1e9d6" },
  dark: { bg: "#101114", fg: "#f2efe8", muted: "#9a978d", line: "rgba(242,239,232,.14)", card: "#181a1f" },
  ink: { bg: "#16150f", fg: "#f6f1e4", muted: "#a39d8b", line: "rgba(246,241,228,.16)", card: "#1f1e17" },
};

export const BASE_CSS = `
.pb-sx{position:absolute;inset:0;overflow:auto;overflow-x:hidden;background:var(--bg);color:var(--fg);font-family:"Geist",system-ui,sans-serif;-webkit-font-smoothing:antialiased;scrollbar-width:thin;line-height:1.4}
.pb-sx *,.pb-sx *::before,.pb-sx *::after{box-sizing:border-box}
.pb-sx h1,.pb-sx h2,.pb-sx h3,.pb-sx h4,.pb-sx p,.pb-sx ul{margin:0;padding:0}
.pb-sx ul{list-style:none}
.pb-sx .serif{font-family:"Instrument Serif",Georgia,serif;font-weight:400;letter-spacing:-.02em}
.pb-sx .mono{font:500 10px/1.2 "Geist Mono",ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase}
.pb-sx .muted{color:var(--muted)}
.pb-sx .wrap{padding:clamp(20px,5vw,64px)}
.pb-sx .btn{display:inline-flex;align-items:center;justify-content:center;gap:.5em;border:0;cursor:pointer;font:500 13px/1 "Geist",sans-serif;padding:.95em 1.4em;border-radius:999px;background:var(--fg);color:var(--bg);text-decoration:none;transition:transform .2s,box-shadow .2s,background .2s}
.pb-sx .btn{white-space:nowrap}
.pb-sx .btn:hover{transform:translateY(-1px)}
.pb-sx .btn.ghost{background:transparent;color:var(--fg);box-shadow:inset 0 0 0 1.5px var(--line)}
.pb-sx .btn.acc{background:var(--ac);color:var(--on-ac)}
.pb-sx a{color:inherit}
.pb-sx :is(.btn,a,button,input,select,textarea,summary,[tabindex]):focus-visible{outline:2px solid var(--ac);outline-offset:3px}
.pb-sx .card{background:var(--card);border:1px solid var(--line);border-radius:18px}
.pb-sx .chip{display:inline-flex;align-items:center;border:1px solid var(--line);border-radius:999px;padding:.5em .9em;font:500 12px/1 "Geist",sans-serif;background:transparent;color:inherit;cursor:pointer;transition:background .2s,color .2s}
.pb-sx .chip[aria-pressed="true"],.pb-sx .chip[aria-selected="true"]{background:var(--fg);color:var(--bg);border-color:var(--fg)}
.pb-sx input,.pb-sx textarea,.pb-sx select{font:inherit;color:inherit;background:transparent;border:1px solid var(--line);border-radius:12px;padding:.85em 1em;width:100%}
.pb-sx .rv{opacity:0;transform:translateY(18px);transition:opacity .7s cubic-bezier(.2,.8,.2,1),transform .7s cubic-bezier(.2,.8,.2,1);transition-delay:calc(var(--i,0)*70ms)}
.pb-sx .rv.in{opacity:1;transform:none}
.pb-sx .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media (prefers-reduced-motion:reduce){.pb-sx .rv{opacity:1;transform:none;transition:none}.pb-sx *{scroll-behavior:auto!important}}
`;

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Set the theme variables on a section root. */
export function applyTone(root: HTMLElement, tone: Tone, accent: string) {
  const t = T[tone] ?? T.light;
  const s = root.style;
  s.setProperty("--bg", t.bg);
  s.setProperty("--fg", t.fg);
  s.setProperty("--muted", t.muted);
  s.setProperty("--line", t.line);
  s.setProperty("--card", t.card);
  s.setProperty("--ac", accent);
  s.setProperty("--on-ac", lum(accent) > 0.45 ? "#16150f" : "#ffffff");
}

/** Create the scrolling section root (class `pb-sx`) inside host. */
export function sectionRoot(host: HTMLElement, label: string, extra = ""): HTMLElement {
  const r = host.ownerDocument.createElement("div");
  r.className = `pb-sx ${extra}`.trim();
  r.setAttribute("role", "region");
  r.setAttribute("aria-label", label);
  host.appendChild(r);
  return r;
}

/** Fade-and-rise any `.rv` element when it scrolls into view (inside `root`). Call again after rebuilding. */
export function reveal(rt: Runtime, root: HTMLElement): () => void {
  const els = [...root.querySelectorAll<HTMLElement>(".rv")];
  els.forEach((e, i) => e.style.setProperty("--i", String(e.dataset.i ?? i % 6)));
  if (rt.reduced || typeof IntersectionObserver === "undefined") {
    els.forEach((e) => e.classList.add("in"));
    return () => {};
  }
  const io = new IntersectionObserver(
    (en) =>
      en.forEach((x) => {
        if (x.isIntersecting) {
          x.target.classList.add("in");
          io.unobserve(x.target);
        }
      }),
    { root, threshold: 0.12 },
  );
  els.forEach((e) => io.observe(e));
  rt.onDestroy(() => io.disconnect());
  return () => io.disconnect();
}

/** A generated picture as a canvas element sized by CSS. */
export function pic(doc: Document, seed: number, w = 480, h = 360, cls = ""): HTMLCanvasElement {
  const c = doc.createElement("canvas");
  c.width = w;
  c.height = h;
  c.className = cls;
  c.setAttribute("aria-hidden", "true");
  c.getContext("2d")!.drawImage(photo(seed, w, h), 0, 0);
  return c;
}

export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
/** Replace every <canvas data-pic="seed:w:h"> in root with a generated picture. */
export function fillPics(root: HTMLElement) {
  root.querySelectorAll<HTMLCanvasElement>("canvas[data-pic]").forEach((c) => {
    const [seed, w, h] = (c.dataset.pic ?? "1:480:360").split(":").map(Number);
    c.width = w;
    c.height = h;
    c.getContext("2d")!.drawImage(photo(seed, w, h), 0, 0);
    c.removeAttribute("data-pic");
    c.setAttribute("aria-hidden", "true");
  });
}


/* ---------- pinned scroll scenes inside the section root ---------- */
/** Add class `pb-scene` to the root: it becomes a size container so a track can be N screens tall. */
export const SCENE_CSS = `
.pb-scene{container-type:size}
.pb-scene .track{position:relative;height:calc(var(--len,4)*100cqh)}
.pb-scene .stage{position:sticky;top:0;height:100cqh;width:100%;overflow:hidden}
.pb-scene .after{position:relative;padding:clamp(28px,6vw,80px);text-align:center}
.pb-scene .after h2{font-size:clamp(28px,5vw,60px);line-height:1}
.pb-scene .stage canvas.fill{position:absolute;inset:0;width:100%;height:100%;display:block}
.pb-scene .ov{z-index:20;position:absolute;inset:0;display:flex;flex-direction:column;justify-content:space-between;padding:clamp(18px,4vw,48px);pointer-events:none;color:var(--ovfg,#fff)}
.pb-scene .ov::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,var(--scrim,rgba(0,0,0,.34)),transparent 34%,transparent 58%,var(--scrim,rgba(0,0,0,.34)));pointer-events:none}
.pb-scene .ov>*{position:relative}
.pb-scene .ov h1{font-size:clamp(32px,7vw,92px);line-height:.92;max-width:11em}
.pb-scene .cap{max-width:28em;font-size:clamp(13px,1.6vw,17px);min-height:3.2em}
`;
export interface SceneOptions {
  /** Track height in screens. */
  length: number;
  /** Scrub by itself while the user is idle; scrolling hands control back. */
  autoplay: boolean;
  speed: number;
}
/**
 * Drive a pinned scene inside a scrolling section root. `getTrack()` returns the `.track` child of `root` (it may be rebuilt).
 * `frame(p, t, dt)` runs every animation frame with the scroll progress 0..1 of the track.
 * Autoplay scrubs by moving the real scroll position, so the page and the scene never disagree.
 * With reduced motion the scene is drawn once at p = 0.62 until the user scrolls.
 */
export function stickyScene(
  rt: Runtime,
  root: HTMLElement,
  getTrack: () => HTMLElement,
  o: SceneOptions,
  frame: (p: number, t: number, dt: number) => void,
) {
  root.classList.add("pb-scene");
  const span = () => Math.max(1, getTrack().offsetHeight - root.clientHeight);
  const top = () => getTrack().getBoundingClientRect().top - root.getBoundingClientRect().top;
  let userUntil = 0;
  let auto = 0;
  let dir = 1;
  let touched = false;
  let lastSet = -1;
  const mark = () => {
    userUntil = performance.now() + 3500;
    touched = true;
  };
  for (const ev of ["wheel", "touchstart", "pointerdown", "keydown"]) rt.on(root, ev, mark, { passive: true });
  rt.on(root, "scroll", () => {
    if (Math.abs(root.scrollTop - lastSet) > 1.5) {
      mark();
      auto = clamp(-top() / span());
    }
    rt.invalidate();
  }, { passive: true });
  rt.raf((t, dt) => {
    const track = getTrack();
    track.style.setProperty("--len", String(Math.max(1.5, o.length)));
    let p = clamp(-top() / span());
    if (rt.reduced && !touched) p = 0.62;
    else if (o.autoplay && !rt.reduced && performance.now() > userUntil) {
      auto += dir * dt * 0.07 * o.speed;
      if (auto > 1.04) dir = -1;
      else if (auto < -0.04) dir = 1;
      p = clamp(auto);
      const y = track.offsetTop + p * span();
      lastSet = y;
      root.scrollTop = y;
    }
    frame(p, t, dt);
  });
  return { progress: () => clamp(-top() / span()) };
}

/** Size a canvas to its element's CSS box (device pixel ratio capped at 2) and return the CSS size. */
export function fitCanvas(c: HTMLCanvasElement): { w: number; h: number; dpr: number } {
  const dpr = Math.min(2, (c.ownerDocument.defaultView?.devicePixelRatio ?? 1) || 1);
  const w = Math.max(1, c.clientWidth);
  const h = Math.max(1, c.clientHeight);
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
  }
  return { w, h, dpr };
}
/** drawImage with object-fit: cover into the rectangle (x, y, w, h). */
export function cover(ctx: CanvasRenderingContext2D, img: CanvasImageSource & { width: number; height: number }, x: number, y: number, w: number, h: number) {
  const s = Math.max(w / img.width, h / img.height);
  const sw = w / s;
  const sh = h / s;
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}

/* ---------- tiny icon set (24px stroke icons drawn for this kit) ---------- */
const IC: Record<string, string> = {
  layers: "M12 3l9 5-9 5-9-5 9-5z M3 13l9 5 9-5",
  bolt: "M13 2L4 14h7l-1 8 9-12h-7l1-8z",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z",
  chart: "M4 20V10 M10 20V4 M16 20v-7 M22 20H2",
  users: "M9 11a4 4 0 100-8 4 4 0 000 8z M2 21c0-4 3-6 7-6s7 2 7 6 M17 4a4 4 0 010 7 M22 21c0-3-2-5-4-5.6",
  globe: "M12 21a9 9 0 100-18 9 9 0 000 18z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18",
  clock: "M12 21a9 9 0 100-18 9 9 0 000 18z M12 7v5l3 2",
  check: "M5 12l5 5 9-10",
  arrow: "M4 12h16 M14 6l6 6-6 6",
  plus: "M12 5v14 M5 12h14",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14z M20 20l-4-4",
  menu: "M4 7h16 M4 12h16 M4 17h16",
  close: "M6 6l12 12 M18 6L6 18",
  mail: "M3 6h18v12H3z M3 7l9 7 9-7",
  spark: "M12 3v6 M12 15v6 M3 12h6 M15 12h6 M6 6l3 3 M15 15l3 3 M18 6l-3 3 M9 15l-3 3",
  chevron: "M6 9l6 6 6-6",
  pin: "M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11z M12 12a2 2 0 100-4 2 2 0 000 4z",
  chat: "M4 5h16v11H9l-5 4V5z",
};
/** Inline SVG icon markup by name (stroke uses currentColor). */
export const icon = (name: string, size = 20) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[name] ?? IC.spark}"/></svg>`;
export const ICON_NAMES = Object.keys(IC);
