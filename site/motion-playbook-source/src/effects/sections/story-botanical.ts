/**
 * Scroll story: botanical (variants: florilegium, rootsong, phototropism, herbarium).
 *  florilegium  - a row of pressed-plant plates slides past a pinned frame; each plate keeps its own hour
 *  rootsong     - roots and shoots grow out of a headline as you scroll
 *  phototropism - a meadow of stems that lean toward a sun that follows the pointer (or arcs across by itself)
 *  herbarium    - a pile of specimen sheets sorts itself into labelled rows and gets stamped "kept"
 * All plants are drawn procedurally (see ./_lib/botany); no images, no third-party artwork.
 */
import { createRuntime, defaultsOf, clamp, lerp, ease, type Handle, type ParamDef } from "../_lib/runtime";
import { rng } from "../_lib/art";
import { drawPlant, PLANT_PALETTES } from "../_lib/botany";
import { applyTone, BASE_CSS, esc, fitCanvas, SCENE_CSS, sectionRoot, stickyScene, TONES, type Tone } from "../_lib/section";

type Variant = "florilegium" | "rootsong" | "phototropism" | "herbarium";
const VARIANTS: Variant[] = ["florilegium", "rootsong", "phototropism", "herbarium"];
const HEADS: Record<Variant, string> = {
  florilegium: "Each stem keeps its own hour.",
  rootsong: "Rooted in what we say aloud.",
  phototropism: "Everything here leans your way.",
  herbarium: "Some things are worth pressing flat.",
};
const TONE_OF: Record<Variant, Tone> = { florilegium: "light", rootsong: "ink", phototropism: "sand", herbarium: "sand" };
export const params: ParamDef[] = [
  { key: "variant", label: "Variant", type: "select", options: VARIANTS, default: "florilegium" },
  { key: "headline", label: "Headline", type: "text", default: HEADS.florilegium },
  { key: "plants", label: "Plant count", type: "range", min: 5, max: 24, step: 1, default: 12 },
  { key: "length", label: "Scroll length (screens)", type: "range", min: 2, max: 8, step: 0.5, default: 4 },
  { key: "autoplay", label: "Scrub by itself", type: "bool", default: true },
  { key: "speed", label: "Auto speed", type: "range", min: 0.3, max: 3, step: 0.1, default: 1 },
  { key: "tone", label: "Tone", type: "select", options: TONES, default: "light" },
  { key: "accent", label: "Accent", type: "color", default: "#d9552e" },
];
export interface Options {
  variant: Variant;
  headline: string;
  plants: number;
  length: number;
  autoplay: boolean;
  speed: number;
  tone: Tone;
  accent: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `${BASE_CSS}${SCENE_CSS}
.pb-sb .ov{--ovfg:var(--fg);--scrim:transparent}
.pb-sb .ov .read{display:flex;justify-content:space-between;gap:12px}
.pb-sb .plate{position:absolute;left:50%;top:54%;width:var(--pw);aspect-ratio:3/4;transform:translate(-50%,-50%);will-change:transform;box-shadow:0 18px 40px rgba(40,30,10,.22);border-radius:3px;background:#efe8d4}
.pb-sb .plate canvas{width:100%;height:100%;display:block;border-radius:3px}
.pb-sb .sheet{position:absolute;left:0;top:0;width:var(--sw);aspect-ratio:3/4;will-change:transform;box-shadow:0 10px 26px rgba(40,30,10,.25);border-radius:2px;background:#efe8d4}
.pb-sb .sheet canvas{width:100%;height:100%;display:block;border-radius:2px}
.pb-sb .sheet b{position:absolute;right:6%;top:5%;transform:rotate(-12deg);border:2px solid var(--ac);color:var(--ac);padding:.15em .5em;font:600 clamp(9px,1.4vw,13px)/1 "Geist Mono",monospace;letter-spacing:.14em;opacity:var(--k,0);border-radius:3px}
.pb-sb .cap span{display:none}
.pb-sb .cap span.on{display:block;animation:pb-sb-in .6s both}
@keyframes pb-sb-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.pb-sb .cap span.on{animation:none}}
`;
const CAPS: Record<Variant, string[]> = {
  florilegium: ["Dawn: the first plate opens before the light does.", "Midday: every face turned to the sun.", "Dusk: the last plate folds for the night."],
  rootsong: ["Under the line, a quiet argument about water.", "The roots reach out sideways before they go deep.", "Above the line, the answer arrives as leaves."],
  phototropism: ["Move the pointer. The meadow follows it.", "No pointer? The sun crosses by itself.", "Taller stems lean further; the young ones lean fastest."],
  herbarium: ["A pile of finds, still in the order they were picked.", "Each sheet finds its place, label down.", "Pressed, named, and kept."],
};
const NAMES = ["Linaria rubra", "Aster minor", "Viola nocturna", "Salvia alba", "Geum aurea", "Silene vesper", "Primula tenuis", "Armeria ora", "Lotus parvus", "Dianthus levis", "Erica brevis", "Nigella pale"];

function specimen(seed: number, w: number, h: number, label: boolean): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d")!;
  const r = rng(seed);
  x.fillStyle = "#eee6d1";
  x.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    x.fillStyle = `rgba(${120 + r() * 40},${100 + r() * 30},${60 + r() * 30},${0.04 + r() * 0.05})`;
    x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
  const st = PLANT_PALETTES[seed % PLANT_PALETTES.length];
  drawPlant(x, w / 2 + (r() - 0.5) * w * 0.1, h * (label ? 0.82 : 0.92), h * (label ? 0.6 : 0.78), seed, st, 1, (r() - 0.5) * 0.6);
  x.globalCompositeOperation = "multiply";
  x.fillStyle = "rgba(200,170,110,.18)";
  x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = "source-over";
  if (label) {
    x.fillStyle = "rgba(255,255,255,.55)";
    x.fillRect(w * 0.1, h * 0.88, w * 0.8, h * 0.08);
    x.fillStyle = "#4a3f2a";
    x.font = `italic ${Math.round(h * 0.04)}px "Instrument Serif", Georgia, serif`;
    x.textBaseline = "middle";
    x.fillText(`${NAMES[seed % NAMES.length]}`, w * 0.13, h * 0.92);
    x.font = `${Math.round(h * 0.024)}px "Geist Mono", monospace`;
    x.textAlign = "right";
    x.fillText(`No. ${String(seed % 97).padStart(3, "0")}`, w * 0.88, h * 0.92);
  }
  x.save();
  for (const [tx, ty, ang] of [[0.2, 0.06, -0.5], [0.8, 0.06, 0.5]] as const) {
    x.translate(w * tx, h * ty);
    x.rotate(ang);
    x.fillStyle = "rgba(225,205,150,.7)";
    x.fillRect(-w * 0.07, -h * 0.015, w * 0.14, h * 0.03);
    x.rotate(-ang);
    x.translate(-w * tx, -h * ty);
  }
  x.restore();
  return c;
}

interface Seg { x0: number; y0: number; x1: number; y1: number; cx: number; cy: number; t0: number; d: number; w: number; up: boolean; tip: boolean }

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-section-story-botanical", css);
  let o: Options = { ...defaults, ...options };
  if (options.variant) {
    if (options.headline === undefined) o.headline = HEADS[options.variant];
    if (options.tone === undefined) o.tone = TONE_OF[options.variant];
  }
  const root = sectionRoot(host, "Scroll story: botanical", "pb-sb");
  rt.onDestroy(() => root.remove());
  let stage!: HTMLElement;
  let read!: HTMLElement;
  let capEls: HTMLElement[] = [];
  let capIdx = -1;
  let cv: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let plates: HTMLElement[] = [];
  let sheets: HTMLElement[] = [];
  let segs: Seg[] = [];
  const light = { x: -1, y: -1 };
  let leans: number[] = [];

  function buildRoots() {
    const r = rng(11);
    segs = [];
    const grow = (x: number, y: number, ang: number, len: number, depth: number, t0: number, up: boolean) => {
      const x1 = x + Math.cos(ang) * len;
      const y1 = y + Math.sin(ang) * len;
      const bend = (r() - 0.5) * len * 0.7;
      const d = 0.16 + (3 - depth) * 0.05;
      segs.push({ x0: x, y0: y, x1, y1, cx: (x + x1) / 2 + Math.cos(ang + Math.PI / 2) * bend, cy: (y + y1) / 2 + Math.sin(ang + Math.PI / 2) * bend, t0, d, w: Math.max(0.6, (4 - depth) * 1.3), up, tip: depth >= 3 });
      if (depth >= 3) return;
      const n = depth === 0 ? 4 : 2;
      for (let i = 0; i < n; i++) grow(x1, y1, ang + (r() - 0.5) * (up ? 1.1 : 1.5) + (i - (n - 1) / 2) * 0.35, len * (0.66 + r() * 0.12), depth + 1, t0 + d * 0.9, up);
    };
    grow(0.5, 0.52, Math.PI / 2, 0.16, 0, 0.02, false);
    grow(0.5, 0.52, Math.PI / 2 + 0.5, 0.12, 0, 0.05, false);
    grow(0.5, 0.52, Math.PI / 2 - 0.5, 0.12, 0, 0.08, false);
    grow(0.5, 0.5, -Math.PI / 2, 0.14, 0, 0.1, true);
    grow(0.48, 0.5, -Math.PI / 2 - 0.4, 0.1, 0, 0.14, true);
    grow(0.52, 0.5, -Math.PI / 2 + 0.4, 0.1, 0, 0.14, true);
  }

  function build() {
    applyTone(root, o.tone, o.accent);
    root.className = `pb-sx pb-sb pb-scene v-${o.variant}`;
    const caps = CAPS[o.variant];
    const v = o.variant;
    const inner =
      v === "rootsong" || v === "phototropism" ? `<canvas class="fill"></canvas>` : v === "florilegium" ? `<div class="row"></div>` : `<div class="sheets"></div>`;
    root.innerHTML = `<div class="track"><div class="stage">${inner}<div class="ov"><h1 class="serif">${esc(o.headline)}</h1><div><p class="cap">${caps.map((c) => `<span>${c}</span>`).join("")}</p><p class="mono read" style="margin-top:10px"><span></span><span class="rd"></span></p></div></div></div></div><div class="after"><p class="mono muted">Scroll back up to start again</p></div>`;
    stage = root.querySelector(".stage")!;
    read = root.querySelector(".rd")!;
    capEls = [...root.querySelectorAll<HTMLElement>(".cap span")];
    capIdx = -1;
    cv = root.querySelector("canvas");
    ctx = cv ? cv.getContext("2d") : null;
    root.querySelector<HTMLElement>(".read span")!.textContent = { florilegium: "Plate set · pressed", rootsong: "Section · root and shoot", phototropism: "Meadow · live", herbarium: "Cabinet · drawer 3" }[v];
    plates = [];
    sheets = [];
    leans = [];
    if (v === "florilegium") {
      const row = root.querySelector(".row")!;
      for (let i = 0; i < 5; i++) {
        const d = document.createElement("div");
        d.className = "plate";
        d.appendChild(specimen(300 + i * 7, 300, 400, true));
        row.appendChild(d);
        plates.push(d);
      }
    } else if (v === "herbarium") {
      const wrap = root.querySelector(".sheets")!;
      for (let i = 0; i < 9; i++) {
        const d = document.createElement("div");
        d.className = "sheet";
        d.appendChild(specimen(500 + i * 13, 240, 320, true));
        const b = document.createElement("b");
        b.textContent = "KEPT";
        d.appendChild(b);
        wrap.appendChild(d);
        sheets.push(d);
      }
    } else if (v === "rootsong") buildRoots();
    stage.onpointermove = (e) => {
      const r = stage.getBoundingClientRect();
      light.x = e.clientX - r.left;
      light.y = e.clientY - r.top;
    };
    stage.onpointerleave = () => (light.x = light.y = -1);
  }

  function florilegium(p: number) {
    const W = stage.clientWidth, H = stage.clientHeight;
    const pw = Math.min(H * 0.56 * 0.75, W * 0.42);
    stage.style.setProperty("--pw", `${pw}px`);
    const pos = p * (plates.length - 1);
    plates.forEach((el, i) => {
      const d = i - pos;
      const a = Math.min(1, Math.abs(d));
      el.style.transform = `translate(calc(-50% + ${d * pw * 1.18}px),-50%) rotate(${d * 3}deg) scale(${1 - a * 0.2})`;
      el.style.opacity = String(1 - a * 0.45);
      el.style.zIndex = String(10 - Math.round(Math.abs(d) * 2));
    });
    const hours = ["05:40", "09:10", "13:00", "18:30", "22:00"];
    read.textContent = `${hours[Math.round(pos)]} · plate ${Math.round(pos) + 1} of ${plates.length}`;
  }

  function sheetsFrame(p: number) {
    const W = stage.clientWidth, H = stage.clientHeight;
    const wide = W > 520;
    const cols = wide ? 4 : 3;
    const n = wide ? 8 : 9;
    const rows = Math.ceil(n / cols);
    const top = H * 0.26;
    const sw = Math.min(W / (cols + 0.5), ((H - top - 16) / rows / 4) * 3 * 0.96);
    const sh = (sw * 4) / 3;
    stage.style.setProperty("--sw", `${sw}px`);
    const gx = (W - cols * sw - (cols - 1) * 10) / 2;
    sheets.forEach((el, i) => {
      el.style.display = i < n ? "" : "none";
      const r = rng(i * 17 + 3);
      const sx = W / 2 - sw / 2 + (r() - 0.5) * sw * 1.1;
      const sy = H * 0.5 - sh / 2 + (r() - 0.5) * sh * 0.5;
      const sr = (r() - 0.5) * 28;
      const col = i % cols, row = Math.floor(i / cols);
      const tx = gx + col * (sw + 10);
      const ty = top + row * (sh + 10);
      const e = ease.inOut(clamp((p - i * 0.035) / 0.5));
      el.style.transform = `translate(${lerp(sx, tx, e)}px,${lerp(sy, ty, e)}px) rotate(${lerp(sr, 0, e)}deg)`;
      el.style.zIndex = String(i);
      el.style.setProperty("--k", String(clamp((p - 0.74 - i * 0.015) / 0.12)));
    });
    read.textContent = `${Math.round(clamp(p / 0.8) * n)} of ${n} sorted`;
  }

  function rootFrame(p: number, w: number, h: number) {
    const c = ctx!;
    c.clearRect(0, 0, w, h);
    const e = clamp(p * 1.1);
    c.lineCap = "round";
    const col = getComputedStyle(root).getPropertyValue("--fg") || "#f6f1e4";
    for (const s of segs) {
      const k = ease.out(clamp((e - s.t0) / s.d));
      if (k <= 0) continue;
      const x0 = s.x0 * w, y0 = s.y0 * h, x1 = s.x1 * w, y1 = s.y1 * h, cx = s.cx * w, cy = s.cy * h;
      const t = k;
      // quadratic point at t via de Casteljau for a partial curve
      const ax = lerp(x0, cx, t), ay = lerp(y0, cy, t);
      const bx = lerp(cx, x1, t), by = lerp(cy, y1, t);
      c.strokeStyle = s.up ? o.accent : col;
      c.globalAlpha = s.up ? 0.95 : 0.55;
      c.lineWidth = s.w;
      c.beginPath();
      c.moveTo(x0, y0);
      c.quadraticCurveTo(ax, ay, lerp(ax, bx, t), lerp(ay, by, t));
      c.stroke();
      if (s.tip && k > 0.9) {
        const ex = lerp(ax, bx, t), ey = lerp(ay, by, t);
        c.globalAlpha = s.up ? 1 : 0.5;
        c.fillStyle = s.up ? o.accent : col;
        c.beginPath();
        if (s.up) c.ellipse(ex, ey - 4, 5 + h * 0.008, 9 + h * 0.012, Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, 0, Math.PI * 2);
        else c.arc(ex, ey, 2.2, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.globalAlpha = 1;
    read.textContent = `Growth ${Math.round(e * 100)}%`;
  }

  function meadow(p: number, t: number, w: number, h: number, dt: number) {
    const c = ctx!;
    const lx = light.x >= 0 ? light.x : w * (0.1 + 0.8 * p);
    const ly = light.y >= 0 ? light.y : h * (0.34 - 0.2 * Math.sin(p * Math.PI));
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#f9e7b8");
    g.addColorStop(1, "#f3dcc1");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const glow = c.createRadialGradient(lx, ly, 0, lx, ly, Math.max(w, h) * 0.55);
    glow.addColorStop(0, "rgba(255,246,200,.95)");
    glow.addColorStop(0.3, "rgba(255,226,150,.35)");
    glow.addColorStop(1, "rgba(255,226,150,0)");
    c.fillStyle = glow;
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#fff8dc";
    c.beginPath();
    c.arc(lx, ly, Math.max(10, h * 0.03), 0, Math.PI * 2);
    c.fill();
    const n = Math.round(o.plants);
    if (leans.length !== n) leans = Array(n).fill(0);
    c.fillStyle = "rgba(70,50,20,.18)";
    c.fillRect(0, h * 0.94, w, h * 0.06);
    for (let i = 0; i < n; i++) {
      const r = rng(i * 7 + 2);
      const px = ((i + 0.5 + (r() - 0.5) * 0.5) / n) * w;
      const ph = h * (0.34 + r() * 0.3);
      const target = clamp((lx - px) / (w * 0.5), -1, 1) * (0.45 + (ph / h) * 0.7);
      leans[i] = lerp(leans[i], target, 1 - Math.exp(-(dt || 0.016) * (3 + r() * 3)));
      const wob = Math.sin(t * 0.9 + i) * 0.015;
      drawPlant(c, px, h * 0.96, ph, 700 + i * 5, PLANT_PALETTES[i % PLANT_PALETTES.length], 1, leans[i] + wob);
    }
    read.textContent = light.x >= 0 ? "Sun: pointer" : "Sun: auto";
  }

  function draw(p: number, t: number, dt: number) {
    const v = o.variant;
    if (v === "florilegium") florilegium(p);
    else if (v === "herbarium") sheetsFrame(p);
    else if (cv && ctx) {
      const { w, h, dpr } = fitCanvas(cv);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (v === "rootsong") rootFrame(p, w, h);
      else meadow(p, t, w, h, dt);
    }
    const idx = p < 0.3 ? 0 : p < 0.72 ? 1 : 2;
    if (idx !== capIdx) {
      capIdx = idx;
      capEls.forEach((el, i) => el.classList.toggle("on", i === idx));
    }
  }

  build();
  const scene = { length: o.length, autoplay: o.autoplay, speed: o.speed };
  stickyScene(rt, root, () => root.querySelector<HTMLElement>(".track")!, scene, draw);
  rt.resize(() => rt.invalidate());

  return rt.handle<Options>({
    update(n) {
      const prev = o;
      o = { ...o, ...n };
      if (n.variant && n.variant !== prev.variant) {
        if (n.headline === undefined && prev.headline === HEADS[prev.variant]) o.headline = HEADS[o.variant];
        if (n.tone === undefined && prev.tone === TONE_OF[prev.variant]) o.tone = TONE_OF[o.variant];
      }
      scene.length = o.length;
      scene.autoplay = o.autoplay;
      scene.speed = o.speed;
      if (o.variant !== prev.variant) {
        const top = root.scrollTop;
        build();
        root.scrollTop = top;
      } else {
        applyTone(root, o.tone, o.accent);
        const h1 = root.querySelector("h1");
        if (h1) h1.textContent = o.headline;
      }
    },
    replay() {
      root.scrollTop = 0;
    },
  });
}
