/**
 * Scroll story: one tree, many looks (joiner).
 * A generated tree is rendered in five treatments (line, flat colour, stipple, mosaic, night). The page starts as
 * scattered tiles, each cut from the same tree but drawn in a different look; scrolling slides them together into
 * one picture, then sweeps a single look across the seams.
 * Canvas 2D, pinned with CSS sticky inside the section scroller. No images, nothing third-party.
 */
import { createRuntime, defaultsOf, clamp, lerp, ease, type Handle, type ParamDef } from "../_lib/runtime";
import { rng } from "../_lib/art";
import { applyTone, BASE_CSS, esc, fitCanvas, SCENE_CSS, sectionRoot, stickyScene, TONES, type Tone } from "../_lib/section";

export const params: ParamDef[] = [
  { key: "headline", label: "Headline", type: "text", default: "One tree, five ways of looking." },
  { key: "grid", label: "Tiles across", type: "range", min: 2, max: 5, step: 1, default: 3 },
  { key: "gap", label: "Seam width (px)", type: "range", min: 0, max: 6, step: 1, default: 2 },
  { key: "length", label: "Scroll length (screens)", type: "range", min: 2, max: 8, step: 0.5, default: 4 },
  { key: "autoplay", label: "Scrub by itself", type: "bool", default: true },
  { key: "speed", label: "Auto speed", type: "range", min: 0.3, max: 3, step: 0.1, default: 1 },
  { key: "tone", label: "Tone", type: "select", options: TONES, default: "light" },
  { key: "accent", label: "Accent", type: "color", default: "#d9552e" },
];
export interface Options {
  headline: string;
  grid: number;
  gap: number;
  length: number;
  autoplay: boolean;
  speed: number;
  tone: Tone;
  accent: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `${BASE_CSS}${SCENE_CSS}
.pb-sj .ov{--ovfg:var(--fg);--scrim:transparent}
.pb-sj .read{display:flex;justify-content:space-between;gap:12px}
.pb-sj .looks{display:flex;gap:6px;flex-wrap:wrap}
.pb-sj .looks span{border:1px solid var(--line);border-radius:999px;padding:.45em .9em;font:500 12px/1 "Geist",sans-serif;background:var(--bg);transition:background .3s,color .3s}
.pb-sj .looks span.on{background:var(--fg);color:var(--bg);border-color:var(--fg)}
`;
const LOOKS = ["Line", "Flat", "Stipple", "Mosaic", "Night"] as const;
const TW = 600;
const TH = 800;

interface Seg { x0: number; y0: number; x1: number; y1: number; w: number }
function treeGeometry() {
  const r = rng(77);
  const segs: Seg[] = [];
  const tips: { x: number; y: number; r: number }[] = [];
  const grow = (x: number, y: number, a: number, len: number, w: number, d: number) => {
    const x1 = x + Math.cos(a) * len;
    const y1 = y + Math.sin(a) * len;
    segs.push({ x0: x, y0: y, x1, y1, w });
    if (d >= 6 || len < 14) {
      tips.push({ x: x1, y: y1, r: 26 + r() * 20 });
      return;
    }
    const n = d < 2 ? 3 : 2;
    for (let i = 0; i < n; i++) grow(x1, y1, a + (i - (n - 1) / 2) * (0.7 + r() * 0.3) + (r() - 0.5) * 0.25, len * (0.72 + r() * 0.08), w * 0.68, d + 1);
    if (d > 2 && r() < 0.5) tips.push({ x: x1, y: y1, r: 18 + r() * 12 });
  };
  grow(TW / 2, TH * 0.97, -Math.PI / 2, TH * 0.25, 22, 0);
  return { segs, tips };
}

function renderLooks(): HTMLCanvasElement[] {
  const { segs, tips } = treeGeometry();
  const mk = () => {
    const c = document.createElement("canvas");
    c.width = TW;
    c.height = TH;
    return [c, c.getContext("2d")!] as const;
  };
  const trunk = (c: CanvasRenderingContext2D, col: string, k = 1) => {
    c.lineCap = "round";
    c.strokeStyle = col;
    for (const s of segs) {
      c.lineWidth = Math.max(1, s.w * k);
      c.beginPath();
      c.moveTo(s.x0, s.y0);
      c.lineTo(s.x1, s.y1);
      c.stroke();
    }
  };
  const out: HTMLCanvasElement[] = [];
  // 0 line
  {
    const [c, x] = mk();
    x.fillStyle = "#f4efe1";
    x.fillRect(0, 0, TW, TH);
    trunk(x, "#1b1a14", 0.35);
    x.strokeStyle = "#1b1a14";
    x.lineWidth = 1.4;
    for (const t of tips) {
      x.beginPath();
      x.arc(t.x, t.y, t.r, 0, Math.PI * 2);
      x.stroke();
    }
    out.push(c);
  }
  // 1 flat
  {
    const [c, x] = mk();
    x.fillStyle = "#efe6cf";
    x.fillRect(0, 0, TW, TH);
    x.fillStyle = "#d9552e";
    x.beginPath();
    x.arc(TW * 0.78, TH * 0.16, 52, 0, Math.PI * 2);
    x.fill();
    trunk(x, "#4a3524");
    const cols = ["#4f7b37", "#6f9a4a", "#3d6a30"];
    tips.forEach((t, i) => {
      x.fillStyle = cols[i % 3];
      x.beginPath();
      x.arc(t.x, t.y, t.r * 1.25, 0, Math.PI * 2);
      x.fill();
    });
    out.push(c);
  }
  // 2 stipple
  {
    const [c, x] = mk();
    x.fillStyle = "#f6f1e4";
    x.fillRect(0, 0, TW, TH);
    const r = rng(3);
    x.fillStyle = "#1b1a14";
    for (const s of segs) {
      const n = Math.hypot(s.x1 - s.x0, s.y1 - s.y0) * s.w * 0.25;
      for (let i = 0; i < n; i++) {
        const k = r();
        x.fillRect(lerp(s.x0, s.x1, k) + (r() - 0.5) * s.w, lerp(s.y0, s.y1, k) + (r() - 0.5) * s.w, 1.6, 1.6);
      }
    }
    for (const t of tips) for (let i = 0; i < 160; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * t.r * 1.25;
      x.fillRect(t.x + Math.cos(a) * d, t.y + Math.sin(a) * d, 1.8, 1.8);
    }
    out.push(c);
  }
  // 3 mosaic (flat, downsampled, upscaled hard)
  {
    const [c, x] = mk();
    const small = document.createElement("canvas");
    small.width = 30;
    small.height = 40;
    small.getContext("2d")!.drawImage(out[1], 0, 0, 30, 40);
    x.imageSmoothingEnabled = false;
    x.drawImage(small, 0, 0, TW, TH);
    out.push(c);
  }
  // 4 night
  {
    const [c, x] = mk();
    const g = x.createLinearGradient(0, 0, 0, TH);
    g.addColorStop(0, "#0e1230");
    g.addColorStop(1, "#262a56");
    x.fillStyle = g;
    x.fillRect(0, 0, TW, TH);
    const r = rng(9);
    x.fillStyle = "#f5e9b0";
    for (let i = 0; i < 60; i++) x.fillRect(r() * TW, r() * TH * 0.7, 1.5, 1.5);
    trunk(x, "#05060f");
    for (const t of tips) {
      const gr = x.createRadialGradient(t.x, t.y, 0, t.x, t.y, t.r * 1.5);
      gr.addColorStop(0, "rgba(255,226,130,.95)");
      gr.addColorStop(0.6, "rgba(255,190,90,.35)");
      gr.addColorStop(1, "rgba(255,190,90,0)");
      x.fillStyle = gr;
      x.beginPath();
      x.arc(t.x, t.y, t.r * 1.5, 0, Math.PI * 2);
      x.fill();
    }
    out.push(c);
  }
  return out;
}

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-section-story-joiner", css);
  let o: Options = { ...defaults, ...options };
  const root = sectionRoot(host, "Scroll story: joiner", "pb-sj");
  rt.onDestroy(() => root.remove());
  const looks = renderLooks();
  let cv!: HTMLCanvasElement;
  let ctx!: CanvasRenderingContext2D;
  let read!: HTMLElement;
  let chips: HTMLElement[] = [];
  let lastLook = -1;

  function build() {
    applyTone(root, o.tone, o.accent);
    root.innerHTML = `<div class="track"><div class="stage"><canvas class="fill"></canvas><div class="ov"><h1 class="serif">${esc(o.headline)}</h1><div><div class="looks" aria-label="Looks">${LOOKS.map((l) => `<span>${l}</span>`).join("")}</div><p class="mono read" style="margin-top:12px"><span>One source image</span><span class="rd"></span></p></div></div></div></div><div class="after"><p class="mono muted">Scroll back up to scatter it again</p></div>`;
    cv = root.querySelector("canvas")!;
    ctx = cv.getContext("2d")!;
    read = root.querySelector(".rd")!;
    chips = [...root.querySelectorAll<HTMLElement>(".looks span")];
    lastLook = -1;
  }

  function draw(p: number) {
    const { w, h, dpr } = fitCanvas(cv);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cs = getComputedStyle(root);
    ctx.fillStyle = cs.getPropertyValue("--bg") || "#f6f3ec";
    ctx.fillRect(0, 0, w, h);
    const cols = Math.round(o.grid);
    const rows = Math.max(2, Math.ceil((cols * 4) / 3));
    const wide = w > 560;
    const ah = h * (wide ? 0.8 : 0.62);
    const aw = Math.min(ah * 0.75, w * 0.9);
    const ah2 = (aw * 4) / 3;
    const cx = wide ? w * 0.68 : w / 2;
    const cy = wide ? h * 0.52 : h * 0.54;
    const join = ease.inOut(clamp(p / 0.5));
    const g = clamp((p - 0.5) / 0.5) * (LOOKS.length - 0.01);
    const tw = aw / cols, th = ah2 / rows;
    const gap = o.gap;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const rd = rng(i * 13 + 5);
        const homeX = cx - aw / 2 + (c + 0.5) * tw;
        const homeY = cy - ah2 / 2 + (r + 0.5) * th;
        const sx = homeX + (rd() - 0.5) * w * 0.8;
        const sy = homeY + (rd() - 0.5) * h * 0.6;
        const x = lerp(sx, homeX, join);
        const y = lerp(sy, homeY, join);
        const rot = lerp((rd() - 0.5) * 0.5, 0, join);
        const sc = lerp(0.55 + rd() * 0.3, 1, join);
        const base = (i * 2 + r) % LOOKS.length;
        const f = p < 0.5 ? base : clamp(g - (c + r) * 0.28, 0, LOOKS.length - 0.01);
        const a = Math.floor(f);
        const b = Math.min(LOOKS.length - 1, a + 1);
        const mix = p < 0.5 ? 0 : f - a;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.scale(sc, sc);
        ctx.beginPath();
        ctx.rect(-tw / 2 + gap / 2, -th / 2 + gap / 2, tw - gap, th - gap);
        ctx.save();
        ctx.clip();
        const sxs = (c * TW) / cols, sys = (r * TH) / rows;
        ctx.drawImage(looks[a], sxs, sys, TW / cols, TH / rows, -tw / 2, -th / 2, tw, th);
        if (mix > 0.01) {
          ctx.globalAlpha = mix;
          ctx.drawImage(looks[b], sxs, sys, TW / cols, TH / rows, -tw / 2, -th / 2, tw, th);
        }
        ctx.restore();
        ctx.lineWidth = 1;
        ctx.strokeStyle = "rgba(0,0,0,.18)";
        ctx.stroke();
        ctx.restore();
      }
    }
    const cur = p < 0.5 ? -1 : Math.min(LOOKS.length - 1, Math.round(g - 0.2));
    if (cur !== lastLook) {
      lastLook = cur;
      chips.forEach((c, i) => c.classList.toggle("on", i === cur));
    }
    read.textContent = p < 0.5 ? `${cols * rows} tiles · mixed` : `Joined · ${LOOKS[Math.max(0, cur)]}`;
  }

  build();
  const scene = { length: o.length, autoplay: o.autoplay, speed: o.speed };
  stickyScene(rt, root, () => root.querySelector<HTMLElement>(".track")!, scene, (p) => draw(p));
  rt.resize(() => rt.invalidate());

  return rt.handle<Options>({
    update(n) {
      o = { ...o, ...n };
      scene.length = o.length;
      scene.autoplay = o.autoplay;
      scene.speed = o.speed;
      applyTone(root, o.tone, o.accent);
      const h1 = root.querySelector("h1");
      if (h1) h1.textContent = o.headline;
    },
    replay() {
      root.scrollTop = 0;
    },
  });
}
