/**
 * 3D perspective grid / depth gallery / immersive thumbnail wall (CSS 3D).
 * A wall of image tiles sits in a perspective container. The pointer tilts the whole wall, tiles near the
 * pointer lift toward you, and a click focuses one tile while the rest recede.
 * Layouts: wall (flat), bowl (curved toward the viewer), tunnel (tiles pushed back with distance from centre).
 */
import { clamp, createRuntime, defaultsOf, lerp, type Handle, type ParamDef } from "../_lib/runtime";
import { photo } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "layout", label: "Layout", type: "select", options: ["wall", "bowl", "tunnel"], default: "wall" },
  { key: "cols", label: "Columns", type: "range", min: 3, max: 9, step: 1, default: 6 },
  { key: "rows", label: "Rows", type: "range", min: 2, max: 6, step: 1, default: 4 },
  { key: "tilt", label: "Pointer tilt (deg)", type: "range", min: 0, max: 30, step: 1, default: 14 },
  { key: "lift", label: "Hover lift (px)", type: "range", min: 0, max: 260, step: 5, default: 130 },
  { key: "gap", label: "Gap (px)", type: "range", min: 0, max: 24, step: 1, default: 8 },
  { key: "perspective", label: "Perspective (px)", type: "range", min: 500, max: 2400, step: 50, default: 1100 },
  { key: "background", label: "Background", type: "color", default: "#14130f" },
];
export interface Options {
  layout: "wall" | "bowl" | "tunnel";
  cols: number;
  rows: number;
  tilt: number;
  lift: number;
  gap: number;
  perspective: number;
  background: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `
.pb-pg{position:relative;width:100%;height:100%;overflow:hidden;touch-action:pan-y}
.pb-pg .world{position:absolute;inset:6% 5%;transform-style:preserve-3d;will-change:transform}
.pb-pg .tile{position:absolute;transform-style:preserve-3d;will-change:transform;cursor:pointer;border-radius:3px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.35);outline:none}
.pb-pg .tile canvas{display:block;width:100%;height:100%;object-fit:cover}
.pb-pg .tile:focus-visible{box-shadow:0 0 0 3px #e2582d,0 10px 30px rgba(0,0,0,.35)}
`;

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-perspective-grid", css);
  let o: Options = { ...defaults, ...options };
  const root = host.ownerDocument.createElement("div");
  root.className = "pb-pg";
  const world = host.ownerDocument.createElement("div");
  world.className = "world";
  root.appendChild(world);
  host.appendChild(root);
  rt.onDestroy(() => root.remove());

  interface T { el: HTMLElement; cx: number; cy: number; z: number; s: number }
  let tiles: T[] = [];
  let focus = -1;
  const ptr = { x: 0.5, y: 0.5, sx: 0.5, sy: 0.5, inside: false };
  let rx = 0;
  let ry = 0;

  function build() {
    world.replaceChildren();
    root.style.background = o.background;
    root.style.perspective = o.perspective + "px";
    tiles = [];
    const n = o.cols * o.rows;
    for (let i = 0; i < n; i++) {
      const el = host.ownerDocument.createElement("div");
      el.className = "tile";
      el.tabIndex = 0;
      el.setAttribute("role", "button");
      el.setAttribute("aria-label", `Image ${i + 1} of ${n}`);
      const src = photo(i + 2, 360, 270);
      const cv = host.ownerDocument.createElement("canvas");
      cv.width = 360;
      cv.height = 270;
      cv.getContext("2d")!.drawImage(src, 0, 0);
      el.appendChild(cv);
      const c = i % o.cols;
      const r = Math.floor(i / o.cols);
      el.onclick = () => (focus = focus === i ? -1 : i);
      el.onkeydown = (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), (focus = focus === i ? -1 : i));
      world.appendChild(el);
      tiles.push({ el, cx: (c + 0.5) / o.cols, cy: (r + 0.5) / o.rows, z: 0, s: 1 });
    }
    layout();
  }
  function layout() {
    const w = world.clientWidth;
    const h = world.clientHeight;
    const tw = (w - o.gap * (o.cols - 1)) / o.cols;
    const th = (h - o.gap * (o.rows - 1)) / o.rows;
    tiles.forEach((t, i) => {
      const c = i % o.cols;
      const r = Math.floor(i / o.cols);
      t.el.style.width = tw + "px";
      t.el.style.height = th + "px";
      t.el.style.left = c * (tw + o.gap) + "px";
      t.el.style.top = r * (th + o.gap) + "px";
    });
  }
  build();
  rt.resize(() => {
    layout();
    rt.invalidate();
  });
  rt.on<PointerEvent>(root, "pointermove", (e) => {
    const r = root.getBoundingClientRect();
    ptr.x = (e.clientX - r.left) / r.width;
    ptr.y = (e.clientY - r.top) / r.height;
    ptr.inside = true;
    rt.invalidate();
  });
  rt.on(root, "pointerleave", () => (ptr.inside = false));

  rt.raf((t, dt) => {
    // idle: a slow circular drift so the wall is alive without a pointer
    const px = ptr.inside || rt.reduced ? ptr.x : 0.5 + Math.cos(t * 0.5) * 0.28;
    const py = ptr.inside || rt.reduced ? ptr.y : 0.5 + Math.sin(t * 0.7) * 0.22;
    ptr.sx = lerp(ptr.sx, px, 1 - Math.exp(-dt * 5));
    ptr.sy = lerp(ptr.sy, py, 1 - Math.exp(-dt * 5));
    rx = lerp(rx, (0.5 - ptr.sy) * o.tilt * 1.2, 0.1);
    ry = lerp(ry, (ptr.sx - 0.5) * o.tilt * 1.6, 0.1);
    world.style.transform = `rotateX(${(rx + (o.layout === "tunnel" ? 0 : 6)).toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    const k = 1 - Math.exp(-dt * 7);
    tiles.forEach((tl, i) => {
      const d = Math.hypot((tl.cx - ptr.sx) * 1.3, tl.cy - ptr.sy);
      let tz = clamp(1 - d / 0.38) ** 2 * o.lift;
      const dc = Math.hypot(tl.cx - 0.5, tl.cy - 0.5);
      if (o.layout === "bowl") tz += (1 - dc * 1.6) * 90;
      if (o.layout === "tunnel") tz -= dc * 380;
      let scale = 1;
      if (focus >= 0) {
        if (i === focus) {
          tz = o.perspective * 0.42;
          scale = 1.15;
        } else tz -= 180;
      }
      tl.z = lerp(tl.z, tz, k);
      tl.s = lerp(tl.s, scale, k);
      const dim = focus >= 0 && i !== focus ? 0.35 : 1;
      let tx = 0;
      let ty = 0;
      if (focus === i) {
        tx = (0.5 - tl.cx) * world.clientWidth;
        ty = (0.5 - tl.cy) * world.clientHeight;
      }
      tl.el.style.transform = `translate3d(${tx}px,${ty}px,${tl.z.toFixed(1)}px) scale(${tl.s.toFixed(3)})`;
      tl.el.style.opacity = String(dim);
      tl.el.style.zIndex = String(Math.round(tl.z + 500));
    });
  });

  return rt.handle<Options>({
    update(n) {
      const rebuild = n.cols !== undefined || n.rows !== undefined;
      o = { ...o, ...n };
      root.style.background = o.background;
      root.style.perspective = o.perspective + "px";
      if (rebuild) build();
      else layout();
    },
    replay() {
      focus = -1;
      tiles.forEach((t) => ((t.z = -400), (t.s = 0.9)));
    },
  });
}
