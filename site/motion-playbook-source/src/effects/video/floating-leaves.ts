/**
 * Floating leaves on water (Canvas 2D).
 * Leaves drift across a pond on slow S-curves, turning and tipping as they go. The pointer sends ripples across
 * the water and nudges nearby leaves; leaves that touch a ripple bob. Palette, wind and count are adjustable.
 */
import { clamp, createRuntime, defaultsOf, type Handle, type ParamDef } from "../_lib/runtime";
import { rng } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "count", label: "Leaves", type: "range", min: 4, max: 40, step: 1, default: 18 },
  { key: "wind", label: "Drift", type: "range", min: 0, max: 2, step: 0.05, default: 1 },
  { key: "palette", label: "Palette", type: "select", options: ["autumn", "spring", "mono"], default: "autumn" },
  { key: "ripples", label: "Ripples", type: "bool", default: true },
  { key: "water", label: "Water", type: "color", default: "#2d6f7a" },
  { key: "waterDeep", label: "Deep water", type: "color", default: "#123c48" },
];
export interface Options {
  count: number;
  wind: number;
  palette: "autumn" | "spring" | "mono";
  ripples: boolean;
  water: string;
  waterDeep: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = ".pb-fl{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y}";

const PAL = {
  autumn: ["#d9541e", "#e8892b", "#c8372d", "#f0b43c", "#8a3a1c"],
  spring: ["#7fbf4d", "#a6d65c", "#4f9d3a", "#c9e27a", "#2f7a3b"],
  mono: ["#e9e6dc", "#cfcabb", "#b3ad9a", "#f6f4ee", "#8f8a78"],
} as const;
interface L { x: number; y: number; vx: number; a: number; va: number; s: number; col: string; ph: number; tip: number; bob: number }
interface Rip { x: number; y: number; t: number }

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-floating-leaves", css);
  let o: Options = { ...defaults, ...options };
  const cv = host.ownerDocument.createElement("canvas");
  cv.className = "pb-fl";
  cv.setAttribute("aria-hidden", "true");
  host.appendChild(cv);
  rt.onDestroy(() => cv.remove());
  const ctx = cv.getContext("2d")!;
  let W = 1;
  let H = 1;
  let dpr = 1;
  let leaves: L[] = [];
  let rips: Rip[] = [];
  const r = rng(23);
  const ptr = { x: -1e3, y: -1e3, vx: 0, vy: 0 };

  const mk = (spawnAtLeft: boolean): L => ({
    x: spawnAtLeft ? -60 : r() * W,
    y: r() * H,
    vx: 12 + r() * 20,
    a: r() * 6.28,
    va: (r() - 0.5) * 0.6,
    s: 16 + r() * 22,
    col: PAL[o.palette][Math.floor(r() * 5)],
    ph: r() * 6.28,
    tip: r() * 6.28,
    bob: 0,
  });
  function build() {
    leaves = Array.from({ length: o.count }, () => mk(false));
    rips = [];
  }
  rt.resize((w, h) => {
    dpr = Math.min(2, host.ownerDocument.defaultView?.devicePixelRatio ?? 1);
    W = w;
    H = h;
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    if (!leaves.length) build();
    rt.invalidate();
  });
  rt.on<PointerEvent>(cv, "pointermove", (e) => {
    const b = cv.getBoundingClientRect();
    const x = e.clientX - b.left;
    const y = e.clientY - b.top;
    ptr.vx = x - ptr.x;
    ptr.vy = y - ptr.y;
    if (o.ripples && Math.hypot(ptr.vx, ptr.vy) > 14 && rips.length < 24) {
      rips.push({ x, y, t: 0 });
      ptr.vx = ptr.vy = 0;
    }
    ptr.x = x;
    ptr.y = y;
  });
  rt.on(cv, "pointerleave", () => (ptr.x = ptr.y = -1e3));
  rt.on<PointerEvent>(cv, "pointerdown", (e) => {
    const b = cv.getBoundingClientRect();
    if (o.ripples) rips.push({ x: e.clientX - b.left, y: e.clientY - b.top, t: 0 });
  });

  /** A leaf outline with a midrib, drawn at the origin, pointing along +x, length 2 * s. */
  function leafPath(s: number) {
    ctx.beginPath();
    ctx.moveTo(-s, 0);
    ctx.bezierCurveTo(-s * 0.4, -s * 0.85, s * 0.55, -s * 0.75, s, 0);
    ctx.bezierCurveTo(s * 0.55, s * 0.75, -s * 0.4, s * 0.85, -s, 0);
    ctx.closePath();
  }

  rt.raf((t, dt) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = ctx.createLinearGradient(0, 0, W * 0.4, H);
    g.addColorStop(0, o.water);
    g.addColorStop(1, o.waterDeep);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // caustic-like soft bands
    ctx.globalAlpha = 0.07;
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      for (let x = 0; x <= W; x += 18) {
        const y = ((i + 0.5) / 9) * H + Math.sin(x * 0.012 + t * 0.5 + i * 1.7) * 10 + Math.sin(x * 0.03 - t * 0.8 + i) * 4;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // ripples
    rips = rips.filter((p) => (p.t += dt) < 2.2);
    ctx.lineWidth = 1.5;
    for (const p of rips) {
      const k = p.t / 2.2;
      for (let j = 0; j < 3; j++) {
        const rr = (k * 120 - j * 14) * (W / 600 + 0.4);
        if (rr <= 0) continue;
        ctx.strokeStyle = `rgba(255,255,255,${(0.35 * (1 - k)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rr, 0, 6.2832);
        ctx.stroke();
      }
    }
    const still = rt.reduced ? 0 : 1;
    for (const l of leaves) {
      l.x += (l.vx * o.wind + Math.sin(t * 0.4 + l.ph) * 6) * dt * still;
      l.y += Math.sin(t * 0.55 + l.ph * 1.3) * 14 * dt * o.wind * still;
      l.a += l.va * dt * o.wind * still;
      // ripples push leaves outward and make them bob
      for (const p of rips) {
        const d = Math.hypot(l.x - p.x, l.y - p.y);
        const front = p.t * 120 * (W / 600 + 0.4);
        if (Math.abs(d - front) < 26) {
          l.x += ((l.x - p.x) / (d + 1)) * 30 * dt * still;
          l.y += ((l.y - p.y) / (d + 1)) * 30 * dt * still;
          l.bob = Math.min(1, l.bob + dt * 4);
          l.va += (r() - 0.5) * dt * 3;
        }
      }
      const pd = Math.hypot(l.x - ptr.x, l.y - ptr.y);
      if (pd < 70) {
        l.x += ((l.x - ptr.x) / (pd + 1)) * 80 * dt * still;
        l.y += ((l.y - ptr.y) / (pd + 1)) * 80 * dt * still;
      }
      l.bob *= Math.exp(-dt * 2);
      l.va = clamp(l.va, -1.2, 1.2);
      if (l.x > W + 60) Object.assign(l, mk(true));
      const tip = Math.cos(t * 0.8 + l.tip) * 0.25 + l.bob * 0.2; // tipping: squash across the width
      const sy = 0.8 + tip * 0.4;
      const scale = 1 + l.bob * 0.1;
      ctx.save();
      ctx.translate(l.x, l.y);
      // soft shadow on the water
      ctx.rotate(l.a);
      ctx.scale(1, sy);
      ctx.save();
      ctx.translate(5, 7);
      ctx.fillStyle = "rgba(0,0,0,.22)";
      leafPath(l.s * scale);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = l.col;
      leafPath(l.s * scale);
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,.28)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-l.s * scale * 1.12, 0);
      ctx.lineTo(l.s * scale * 0.85, 0);
      for (let k = -2; k <= 2; k++) {
        if (!k) continue;
        ctx.moveTo(k * l.s * 0.25, 0);
        ctx.lineTo(k * l.s * 0.25 + l.s * 0.18, -l.s * 0.38);
        ctx.moveTo(k * l.s * 0.25, 0);
        ctx.lineTo(k * l.s * 0.25 + l.s * 0.18, l.s * 0.38);
      }
      ctx.stroke();
      ctx.restore();
    }
  });

  return rt.handle<Options>({
    update(n) {
      const rebuild = n.count !== undefined || n.palette !== undefined;
      o = { ...o, ...n };
      if (rebuild) build();
      rt.invalidate();
    },
    replay: build,
  });
}
