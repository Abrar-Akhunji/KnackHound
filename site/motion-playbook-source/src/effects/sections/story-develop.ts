/**
 * Scroll story: images that develop (variants: condensation, cyanotype, pigment).
 *  condensation - a picture behind fogged glass; scrolling thins the fog, the pointer wipes it, drops run down
 *  cyanotype    - a sun-print: the paper turns Prussian blue where the picture is darkest as exposure rises
 *  pigment      - ink blots spread through a paper sheet and reveal a picture inside each stain; click to add drops
 * Canvas 2D. Pinned with CSS sticky inside the section scroller. All pictures are generated, all copy invented.
 */
import { createRuntime, defaultsOf, clamp, lerp, type Handle, type ParamDef } from "../_lib/runtime";
import { photo, rng } from "../_lib/art";
import { applyTone, BASE_CSS, cover, esc, fitCanvas, SCENE_CSS, sectionRoot, stickyScene, TONES, type Tone } from "../_lib/section";

type Variant = "condensation" | "cyanotype" | "pigment";
const HEADS: Record<Variant, string> = {
  condensation: "Breathe on the glass.",
  cyanotype: "Exposed slowly, to daylight.",
  pigment: "Every drop spreads its own way.",
};
export const params: ParamDef[] = [
  { key: "variant", label: "Variant", type: "select", options: ["condensation", "cyanotype", "pigment"], default: "condensation" },
  { key: "headline", label: "Headline", type: "text", default: HEADS.condensation },
  { key: "amount", label: "Effect strength", type: "range", min: 0.3, max: 1.5, step: 0.05, default: 1 },
  { key: "length", label: "Scroll length (screens)", type: "range", min: 2, max: 8, step: 0.5, default: 4 },
  { key: "autoplay", label: "Scrub by itself", type: "bool", default: true },
  { key: "speed", label: "Auto speed", type: "range", min: 0.3, max: 3, step: 0.1, default: 1 },
  { key: "tone", label: "Tone", type: "select", options: TONES, default: "light" },
  { key: "accent", label: "Accent", type: "color", default: "#2f6fb5" },
];
export interface Options {
  variant: Variant;
  headline: string;
  amount: number;
  length: number;
  autoplay: boolean;
  speed: number;
  tone: Tone;
  accent: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `${BASE_CSS}${SCENE_CSS}
.pb-sd .stage{background:var(--bg)}
.pb-sd .ov .read{display:flex;justify-content:space-between;gap:12px}
.pb-sd.v-cyanotype .ov,.pb-sd.v-pigment .ov{--ovfg:var(--fg);--scrim:transparent}
.pb-sd.v-cyanotype .ov{--ovfg:#14284f}
.pb-sd.v-condensation .ov{--ovfg:#1b2a22;--scrim:rgba(255,255,255,.28)}
.pb-sd .cap span{display:none}
.pb-sd .cap span.on{display:block;animation:pb-sd-in .6s both}
@keyframes pb-sd-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.pb-sd .cap span.on{animation:none}}
`;
const CAPS: Record<Variant, string[]> = {
  condensation: ["Warm air meets a cold pane. Nothing is visible yet.", "Wipe with the pointer, or keep scrolling and the glass clears itself.", "Clear. Leave it a moment and the fog creeps back in."],
  cyanotype: ["A sheet of coated paper, still pale in the dark.", "The darkest parts of the picture print first.", "Rinsed and dried: one blue, every shade of it."],
  pigment: ["Three drops on bare paper.", "Each stain finds its own edge and carries a picture with it.", "Click the page to add a drop of your own."],
};

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-section-story-develop", css);
  let o: Options = { ...defaults, ...options };
  if (options.variant && options.headline === undefined) o.headline = HEADS[options.variant];
  const root = sectionRoot(host, "Scroll story: develop", "pb-sd");
  rt.onDestroy(() => root.remove());
  const doc = host.ownerDocument;
  let pics: HTMLCanvasElement[] = [];
  let cv!: HTMLCanvasElement;
  let ctx!: CanvasRenderingContext2D;
  let read!: HTMLElement;
  let capEls: HTMLElement[] = [];
  let capIdx = -1;
  // condensation state
  const fog = doc.createElement("canvas");
  let fogBase: HTMLCanvasElement | null = null;
  let drops: { x: number; y: number; r: number; v: number }[] = [];
  const ptr = { x: -1, y: -1, px: -1, py: -1 };
  // cyanotype state
  const dens = doc.createElement("canvas");
  let densData: Uint8ClampedArray | null = null;
  const printC = doc.createElement("canvas");
  // pigment state
  let blots: { x: number; y: number; t0: number; seed: number; hue: number; pic: number; manual: boolean }[] = [];

  function loadPics() {
    const seeds = o.variant === "condensation" ? [61] : o.variant === "cyanotype" ? [72] : [81, 84, 87, 90, 93];
    pics = seeds.map((s) => photo(s, 800, 560));
    densData = null;
    fogBase = null;
    drops = [];
    blots = [];
  }

  function build() {
    applyTone(root, o.tone, o.accent);
    root.className = `pb-sx pb-sd pb-scene v-${o.variant}`;
    const caps = CAPS[o.variant];
    root.innerHTML = `<div class="track"><div class="stage"><canvas class="fill"></canvas><div class="ov"><h1 class="serif">${esc(o.headline)}</h1><div><p class="cap">${caps.map((c) => `<span>${c}</span>`).join("")}</p><p class="mono read" style="margin-top:10px"><span></span><span class="rd"></span></p></div></div></div></div><div class="after"><p class="mono muted">Scroll back up to run it again</p></div>`;
    cv = root.querySelector("canvas")!;
    ctx = cv.getContext("2d")!;
    read = root.querySelector(".rd")!;
    capEls = [...root.querySelectorAll<HTMLElement>(".cap span")];
    capIdx = -1;
    root.querySelector<HTMLElement>(".read span")!.textContent = o.variant === "condensation" ? "Glass · 4°C outside" : o.variant === "cyanotype" ? "Print · daylight" : "Sheet · cold-press";
    loadPics();
    const stage = root.querySelector<HTMLElement>(".stage")!;
    const move = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      ptr.x = e.clientX - r.left;
      ptr.y = e.clientY - r.top;
    };
    stage.onpointermove = move;
    stage.onpointerleave = () => (ptr.x = ptr.y = -1);
    stage.onpointerdown = (e) => {
      move(e);
      if (o.variant === "pigment" && blots.length < 14) {
        const r = rng(blots.length * 31 + 7);
        blots.push({ x: ptr.x, y: ptr.y, t0: rt.time(), seed: 100 + blots.length, hue: Math.floor(r() * 360), pic: blots.length % pics.length, manual: true });
        rt.invalidate();
      }
    };
  }

  /* ---------- condensation ---------- */
  function drawFog(p: number, w: number, h: number, dt: number) {
    if (fog.width !== w || fog.height !== h || !fogBase) {
      fog.width = w;
      fog.height = h;
      const b = (fogBase = doc.createElement("canvas"));
      b.width = w;
      b.height = h;
      const c = b.getContext("2d")!;
      c.fillStyle = "#dfe8e3";
      c.fillRect(0, 0, w, h);
      const r = rng(4);
      for (let i = 0; i < 900; i++) {
        c.fillStyle = `rgba(${230 + r() * 25},${240 + r() * 15},${236 + r() * 19},${0.05 + r() * 0.12})`;
        c.beginPath();
        c.arc(r() * w, r() * h, 6 + r() * 36, 0, Math.PI * 2);
        c.fill();
      }
      fog.getContext("2d")!.drawImage(b, 0, 0);
      drops = Array.from({ length: Math.round((w * h) / 9000) }, () => ({ x: r() * w, y: r() * h, r: 2 + r() * 5, v: r() < 0.25 ? 14 + r() * 40 : 0 }));
    }
    const f = fog.getContext("2d")!;
    // creeping fog regrowth
    f.globalCompositeOperation = "source-over";
    f.globalAlpha = Math.min(0.05, dt * 0.35) * 0.5;
    f.drawImage(fogBase!, 0, 0);
    f.globalAlpha = 1;
    f.globalCompositeOperation = "destination-out";
    // scroll clears the glass from the top down in a soft wave
    const wave = p * 1.25 * h;
    const edge = wave + h * 0.12;
    const g = f.createLinearGradient(0, 0, 0, edge);
    const peak = 0.12 * o.amount;
    g.addColorStop(0, `rgba(0,0,0,${peak})`);
    g.addColorStop(clamp(wave / edge, 0.01, 0.99), `rgba(0,0,0,${peak})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    f.fillStyle = g;
    f.fillRect(0, 0, w, edge);
    // pointer wipe
    if (ptr.x >= 0) {
      const x0 = ptr.px < 0 ? ptr.x : ptr.px;
      const y0 = ptr.py < 0 ? ptr.y : ptr.py;
      f.strokeStyle = "rgba(0,0,0,.9)";
      f.lineWidth = Math.max(34, w * 0.05);
      f.lineCap = "round";
      f.beginPath();
      f.moveTo(x0, y0);
      f.lineTo(ptr.x, ptr.y);
      f.stroke();
    }
    ptr.px = ptr.x;
    ptr.py = ptr.y;
    // drops: slide and leave a thin clear trail
    for (const d of drops) {
      if (d.v > 0) {
        d.y += d.v * dt;
        f.fillStyle = "rgba(0,0,0,.8)";
        f.fillRect(d.x - d.r * 0.4, d.y - d.v * dt - 1, d.r * 0.8, d.v * dt + 2);
        if (d.y > h + 10) {
          d.y = -10;
          d.x = Math.random() * w;
        }
      }
    }
    f.globalCompositeOperation = "source-over";
  }
  function condensation(p: number, w: number, h: number, dt: number) {
    ctx.fillStyle = "#0f1a14";
    ctx.fillRect(0, 0, w, h);
    cover(ctx, pics[0], 0, 0, w, h);
    drawFog(p, w, h, dt);
    ctx.globalAlpha = 1 - clamp(p * 0.55) * 0.6 / Math.max(0.5, o.amount);
    ctx.drawImage(fog, 0, 0, w, h);
    ctx.globalAlpha = 1;
    for (const d of drops) {
      const gx = ctx.createRadialGradient(d.x - d.r * 0.3, d.y - d.r * 0.3, 0, d.x, d.y, d.r);
      gx.addColorStop(0, "rgba(255,255,255,.85)");
      gx.addColorStop(0.5, "rgba(255,255,255,.18)");
      gx.addColorStop(1, "rgba(30,50,40,.28)");
      ctx.fillStyle = gx;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    read.textContent = `Clarity ${Math.round(clamp(p) * 100)}%`;
  }

  /* ---------- cyanotype ---------- */
  function cyanotype(p: number, w: number, h: number) {
    const W = 360;
    const H = Math.round((W * 560) / 800);
    if (!densData) {
      dens.width = W;
      dens.height = H;
      const c = dens.getContext("2d", { willReadFrequently: true })!;
      c.drawImage(pics[0], 0, 0, W, H);
      densData = c.getImageData(0, 0, W, H).data;
      printC.width = W;
      printC.height = H;
    }
    const pc = printC.getContext("2d")!;
    const id = pc.createImageData(W, H);
    const e = clamp(p * 1.15 * Math.pow(o.amount, 0.6));
    for (let i = 0; i < W * H; i++) {
      const r = densData[i * 4] / 255, g = densData[i * 4 + 1] / 255, b = densData[i * 4 + 2] / 255;
      const d = 1 - (0.3 * r + 0.59 * g + 0.11 * b);
      const t = clamp((d - (1 - e) * 0.85) * 3.2);
      const a = t * t * (3 - 2 * t);
      // paper (warm white) to Prussian blue, with a little paper grain
      const gr = ((i * 2654435761) >>> 24) / 255 * 8;
      id.data[i * 4] = lerp(236, 14 + (1 - a) * 6, a) - gr;
      id.data[i * 4 + 1] = lerp(230, 44 + d * 20, a) - gr;
      id.data[i * 4 + 2] = lerp(214, 96 + d * 30, a) - gr;
      id.data[i * 4 + 3] = 255;
    }
    pc.putImageData(id, 0, 0);
    ctx.fillStyle = "#ece6d6";
    ctx.fillRect(0, 0, w, h);
    const pw = Math.min(w * 0.8, (h * 0.5 * 800) / 560);
    const ph = (pw * 560) / 800;
    const x = (w - pw) / 2, y = h * 0.27;
    ctx.save();
    ctx.shadowColor = "rgba(30,24,10,.25)";
    ctx.shadowBlur = 24;
    ctx.fillStyle = "#f4efe1";
    ctx.fillRect(x - 14, y - 14, pw + 28, ph + 28);
    ctx.restore();
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(printC, x, y, pw, ph);
    // the lamp
    const lx = lerp(w * 0.12, w * 0.88, p);
    const gl = ctx.createRadialGradient(lx, 30, 2, lx, 30, 120);
    gl.addColorStop(0, "rgba(255,235,160,.95)");
    gl.addColorStop(1, "rgba(255,235,160,0)");
    ctx.fillStyle = gl;
    ctx.fillRect(lx - 130, -90, 260, 240);
    read.textContent = `Exposure ${String(Math.floor(e * 14)).padStart(2, "0")}:${String(Math.floor((e * 14 * 60) % 60)).padStart(2, "0")}`;
  }

  /* ---------- pigment ---------- */
  function blotPath(c: CanvasRenderingContext2D, x: number, y: number, R: number, seed: number) {
    const r = rng(seed);
    const n = 44;
    const ph = Array.from({ length: 4 }, () => r() * 6.28);
    c.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const k = 1 + 0.16 * Math.sin(a * 3 + ph[0]) + 0.1 * Math.sin(a * 5 + ph[1]) + 0.07 * Math.sin(a * 9 + ph[2]) + 0.04 * Math.sin(a * 17 + ph[3]);
      const px = x + Math.cos(a) * R * k;
      const py = y + Math.sin(a) * R * k;
      if (i) c.lineTo(px, py);
      else c.moveTo(px, py);
    }
    c.closePath();
  }
  function pigment(p: number, w: number, h: number, t: number) {
    ctx.fillStyle = "#e6e1d6";
    ctx.fillRect(0, 0, w, h);
    if (!blots.some((b) => !b.manual)) {
      const pts = [[0.26, 0.42], [0.62, 0.34], [0.74, 0.7]];
      pts.forEach(([x, y], i) => blots.unshift({ x: x * w, y: y * h, t0: 0, seed: 20 + i * 5, hue: [14, 210, 90][i], pic: i, manual: false }));
    }
    const base = Math.min(w, h);
    blots.forEach((b, i) => {
      let k: number;
      if (!b.manual) k = clamp((p - 0.06 - i * 0.12) / 0.6);
      else k = clamp((t - b.t0) / 3.2);
      k = 1 - Math.pow(1 - k, 3);
      if (k <= 0.003) return;
      const R = base * (b.manual ? 0.2 : 0.3) * o.amount * k;
      // wet halo
      ctx.save();
      blotPath(ctx, b.x, b.y, R * 1.08, b.seed + 1);
      ctx.fillStyle = `hsla(${b.hue},45%,45%,.14)`;
      ctx.fill();
      ctx.restore();
      ctx.save();
      blotPath(ctx, b.x, b.y, R, b.seed);
      ctx.clip();
      ctx.globalAlpha = 0.95;
      const pic = pics[b.pic % pics.length];
      cover(ctx, pic, b.x - R * 1.3, b.y - R * 1.3, R * 2.6, R * 2.6);
      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = `hsla(${b.hue},70%,60%,.55)`;
      ctx.fillRect(b.x - R * 1.4, b.y - R * 1.4, R * 2.8, R * 2.8);
      ctx.restore();
      ctx.save();
      blotPath(ctx, b.x, b.y, R, b.seed);
      ctx.strokeStyle = `hsla(${b.hue},65%,25%,.7)`;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    });
    read.textContent = `${blots.length} drop${blots.length === 1 ? "" : "s"} on the sheet`;
  }

  function draw(p: number, t: number, dt: number) {
    const { w, h, dpr } = fitCanvas(cv);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (o.variant === "condensation") condensation(p, w, h, dt || 0.016);
    else if (o.variant === "cyanotype") cyanotype(p, w, h);
    else pigment(p, w, h, t);
    const idx = p < 0.3 ? 0 : p < 0.72 ? 1 : 2;
    if (idx !== capIdx) {
      capIdx = idx;
      capEls.forEach((el, i) => el.classList.toggle("on", i === idx));
    }
  }

  build();
  const scene = { length: o.length, autoplay: o.autoplay, speed: o.speed };
  stickyScene(rt, root, () => root.querySelector<HTMLElement>(".track")!, scene, draw);
  rt.resize(() => {
    fogBase = null;
    rt.invalidate();
  });

  return rt.handle<Options>({
    update(n) {
      const prev = o;
      o = { ...o, ...n };
      if (n.variant && n.variant !== prev.variant && !n.headline && prev.headline === HEADS[prev.variant]) o.headline = HEADS[o.variant];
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
      blots = blots.filter((b) => !b.manual);
      fogBase = null;
    },
  });
}
