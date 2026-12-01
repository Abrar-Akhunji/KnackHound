/**
 * Interactive character sphere (Canvas 2D with real 3D projection).
 * ~420 glyphs sit on a Fibonacci sphere. Drag to rotate with inertia; the pointer repels nearby glyphs in
 * screen space; a click sends a shockwave through the sphere. Glyph size and brightness follow depth.
 */
import { clamp, createRuntime, defaultsOf, lerp, type Handle, type ParamDef } from "../_lib/runtime";

export const params: ParamDef[] = [
  { key: "glyphs", label: "Characters", type: "text", default: "MOTION✦PLAYBOOK" },
  { key: "count", label: "Glyph count", type: "range", min: 80, max: 800, step: 10, default: 460 },
  { key: "size", label: "Glyph size", type: "range", min: 10, max: 34, step: 1, default: 24 },
  { key: "spin", label: "Idle spin", type: "range", min: 0, max: 1.5, step: 0.05, default: 0.35 },
  { key: "repel", label: "Pointer repel", type: "range", min: 0, max: 2, step: 0.05, default: 1 },
  { key: "ink", label: "Ink", type: "color", default: "#14130f" },
  { key: "accent", label: "Accent", type: "color", default: "#e2582d" },
  { key: "background", label: "Background", type: "color", default: "#f3f0e7" },
];
export interface Options {
  glyphs: string;
  count: number;
  size: number;
  spin: number;
  repel: number;
  ink: string;
  accent: string;
  background: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = "";

interface G { x: number; y: number; z: number; c: string; ox: number; oy: number; vx: number; vy: number; hot: number }

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  let o: Options = { ...defaults, ...options };
  const cv = host.ownerDocument.createElement("canvas");
  cv.setAttribute("aria-hidden", "true");
  cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab";
  host.appendChild(cv);
  rt.onDestroy(() => cv.remove());
  const ctx = cv.getContext("2d")!;
  let W = 1;
  let H = 1;
  let dpr = 1;
  let pts: G[] = [];
  let rx = 0.3;
  let ry = 0;
  let vy = 0;
  let vx = 0;
  const ptr = { x: -999, y: -999, down: false, lx: 0, ly: 0 };
  let wave = -1;

  function build() {
    const chars = [...(o.glyphs.trim() || "●")];
    pts = Array.from({ length: o.count }, (_, i) => {
      const y = 1 - ((i + 0.5) / o.count) * 2;
      const r = Math.sqrt(1 - y * y);
      const a = i * 2.399963;
      return { x: Math.cos(a) * r, y, z: Math.sin(a) * r, c: chars[i % chars.length], ox: 0, oy: 0, vx: 0, vy: 0, hot: i % 23 === 0 ? 1 : 0 };
    });
  }
  build();
  rt.resize((w, h) => {
    dpr = Math.min(2, devicePixelRatio || 1);
    W = w;
    H = h;
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  });
  rt.on<PointerEvent>(cv, "pointermove", (e) => {
    const r = cv.getBoundingClientRect();
    ptr.x = e.clientX - r.left;
    ptr.y = e.clientY - r.top;
    if (ptr.down) {
      vy = (e.clientX - ptr.lx) * 0.006 * 60;
      vx = (e.clientY - ptr.ly) * 0.004 * 60;
      ry += (e.clientX - ptr.lx) * 0.006;
      rx = clamp(rx + (e.clientY - ptr.ly) * 0.004, -1.2, 1.2);
    }
    ptr.lx = e.clientX;
    ptr.ly = e.clientY;
    rt.invalidate();
  });
  rt.on<PointerEvent>(cv, "pointerdown", (e) => {
    ptr.down = true;
    ptr.lx = e.clientX;
    ptr.ly = e.clientY;
    cv.setPointerCapture(e.pointerId);
    wave = 0;
  });
  rt.on(cv, "pointerup", () => (ptr.down = false));
  rt.on(cv, "pointerleave", () => {
    ptr.x = ptr.y = -999;
    ptr.down = false;
  });

  rt.raf((_t, dt) => {
    if (!ptr.down) {
      vy = lerp(vy, o.spin * 0.6, 1 - Math.exp(-dt * 1.6));
      vx = lerp(vx, 0, 1 - Math.exp(-dt * 3));
      ry += vy * dt;
      rx = clamp(rx + vx * dt, -1.2, 1.2);
    }
    if (wave >= 0) wave += dt * 1.6;
    if (wave > 1.6) wave = -1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = o.background;
    ctx.fillRect(0, 0, W, H);
    const R = Math.min(W, H) * 0.36;
    const cx = W / 2;
    const cy = H / 2;
    const cyc = Math.cos(ry);
    const syc = Math.sin(ry);
    const cxc = Math.cos(rx);
    const sxc = Math.sin(rx);
    const proj = pts.map((p) => {
      const x1 = p.x * cyc + p.z * syc;
      const z1 = -p.x * syc + p.z * cyc;
      const y2 = p.y * cxc - z1 * sxc;
      const z2 = p.y * sxc + z1 * cxc;
      return { p, x: x1, y: y2, z: z2 };
    });
    proj.sort((a, b) => a.z - b.z);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const q of proj) {
      const persp = 1 / (1.9 - q.z * 0.55);
      let sx = cx + q.x * R * persp * 1.9;
      let sy = cy + q.y * R * persp * 1.9;
      const g = q.p;
      // repel from pointer in screen space, spring back
      const dx = sx - ptr.x;
      const dy = sy - ptr.y;
      const d = Math.hypot(dx, dy) || 1;
      const rad = R * 0.55;
      if (d < rad && o.repel > 0) {
        const f = (1 - d / rad) ** 2 * o.repel * R * 0.45;
        g.vx += (dx / d) * f * dt * 9;
        g.vy += (dy / d) * f * dt * 9;
      }
      if (wave >= 0) {
        const ring = Math.abs(Math.acos(clamp(q.z, -1, 1)) - wave) < 0.18 ? 1 : 0;
        g.vx += q.x * ring * R * dt * 14;
        g.vy += q.y * ring * R * dt * 14;
      }
      g.ox += g.vx * dt * 6;
      g.oy += g.vy * dt * 6;
      g.vx *= 0.86;
      g.vy *= 0.86;
      g.ox *= 1 - Math.min(1, dt * 5);
      g.oy *= 1 - Math.min(1, dt * 5);
      sx += g.ox;
      sy += g.oy;
      const depth = q.z * 0.5 + 0.5;
      ctx.globalAlpha = 0.18 + depth * 0.82;
      ctx.fillStyle = g.hot ? o.accent : o.ink;
      ctx.font = `600 ${(o.size * (0.55 + persp * 0.9)).toFixed(1)}px "Geist","Helvetica Neue",system-ui,sans-serif`;
      ctx.fillText(g.c, sx, sy);
    }
    ctx.globalAlpha = 1;
  });

  return rt.handle<Options>({
    update(next) {
      const re = next.glyphs !== undefined || next.count !== undefined;
      o = { ...o, ...next };
      if (re) build();
    },
    replay() {
      ry = 0;
      rx = 0.3;
      wave = 0;
    },
  });
}
