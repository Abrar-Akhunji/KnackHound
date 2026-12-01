/**
 * Grid tile reveal & block mask transition (Canvas 2D).
 * Picture A is replaced by picture B tile by tile. Choose how each tile appears (scale, slide, wipe, flip) and
 * the order they follow (diagonal, random, spiral, rows, centre-out). Click to trigger; it also loops.
 */
import { clamp, createRuntime, defaultsOf, ease, type Handle, type ParamDef } from "../_lib/runtime";
import { resolveImages } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "style", label: "Tile style", type: "select", options: ["scale", "slide", "wipe", "flip"], default: "scale" },
  { key: "pattern", label: "Order", type: "select", options: ["diagonal", "random", "spiral", "rows", "centre-out"], default: "diagonal" },
  { key: "cols", label: "Columns", type: "range", min: 3, max: 20, step: 1, default: 10 },
  { key: "duration", label: "Total duration (s)", type: "range", min: 0.6, max: 4, step: 0.1, default: 1.6 },
  { key: "hold", label: "Hold (s)", type: "range", min: 0.4, max: 5, step: 0.1, default: 1.4 },
  { key: "gap", label: "Tile gap (px)", type: "range", min: 0, max: 6, step: 1, default: 0 },
  { key: "loop", label: "Loop", type: "bool", default: true },
  { key: "background", label: "Gap colour", type: "color", default: "#111111" },
];
export interface Options {
  style: "scale" | "slide" | "wipe" | "flip";
  pattern: "diagonal" | "random" | "spiral" | "rows" | "centre-out";
  cols: number;
  duration: number;
  hold: number;
  gap: number;
  loop: boolean;
  background: string;
  /** Optional image URLs. Defaults to generated pictures. */
  images?: string[];
}
export const defaults = defaultsOf<Options>(params);
export const css = ".pb-tr{position:absolute;inset:0;display:block;width:100%;height:100%;cursor:pointer}";

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-tile-reveal", css);
  let o: Options = { ...defaults, ...options };
  const cv = host.ownerDocument.createElement("canvas");
  cv.className = "pb-tr";
  cv.setAttribute("role", "img");
  cv.setAttribute("aria-label", "Picture transition between two photos, tile by tile. Click to play.");
  host.appendChild(cv);
  rt.onDestroy(() => cv.remove());
  const ctx = cv.getContext("2d")!;
  let srcs: TexImageSource[] = [];
  let layers: HTMLCanvasElement[] = [];
  let W = 1;
  let H = 1;
  let dpr = 1;
  let idx = 0;
  let t = 0; // time inside the current transition
  let state: "hold" | "run" = "hold";
  let delays: number[] = [];
  let rows = 1;
  let gen = 0;

  const cover = (src: TexImageSource) => {
    const c = host.ownerDocument.createElement("canvas");
    c.width = Math.max(1, Math.round(W * dpr));
    c.height = Math.max(1, Math.round(H * dpr));
    const x = c.getContext("2d")!;
    const sw = (src as HTMLCanvasElement).width || (src as HTMLImageElement).naturalWidth || 1;
    const sh = (src as HTMLCanvasElement).height || (src as HTMLImageElement).naturalHeight || 1;
    const k = Math.max(c.width / sw, c.height / sh);
    x.drawImage(src as CanvasImageSource, (c.width - sw * k) / 2, (c.height - sh * k) / 2, sw * k, sh * k);
    return c;
  };
  const prep = () => {
    if (!srcs.length) return;
    layers = [srcs[idx % srcs.length], srcs[(idx + 1) % srcs.length]].map(cover);
  };
  function order() {
    const cols = o.cols;
    rows = Math.max(2, Math.round((cols * H) / W));
    const n = cols * rows;
    const v: number[] = [];
    const rnd = (i: number) => {
      const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
      return s - Math.floor(s);
    };
    for (let i = 0; i < n; i++) {
      const cx = i % cols;
      const cy = Math.floor(i / cols);
      let d: number;
      if (o.pattern === "diagonal") d = (cx + cy) / (cols + rows - 2);
      else if (o.pattern === "random") d = rnd(i);
      else if (o.pattern === "rows") d = (cy + cx / cols) / rows;
      else if (o.pattern === "centre-out") d = Math.hypot(cx - (cols - 1) / 2, cy - (rows - 1) / 2) / Math.hypot(cols / 2, rows / 2);
      else {
        // spiral: outer rings first, with a small angular offset so each ring unwinds
        const ring = Math.min(cx, cy, cols - 1 - cx, rows - 1 - cy);
        const maxRing = Math.max(1, Math.floor((Math.min(cols, rows) - 1) / 2));
        const a = Math.atan2(cy - (rows - 1) / 2, cx - (cols - 1) / 2);
        d = (1 - ring / maxRing) * 0.85 + ((a / Math.PI + 1) / 2) * 0.15;
      }
      v.push(d);
    }
    const lo = Math.min(...v);
    const hi = Math.max(...v) - lo || 1;
    delays = v.map((x) => (x - lo) / hi);
  }
  function size(w: number, h: number) {
    W = w;
    H = h;
    dpr = Math.min(2, host.ownerDocument.defaultView?.devicePixelRatio ?? 1);
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    order();
    prep();
    rt.invalidate();
  }
  async function load() {
    const mine = ++gen;
    const r = await resolveImages(o.images, 4, 1024, 680, 90);
    if (mine !== gen) return;
    srcs = r;
    idx = 0;
    prep();
    rt.invalidate();
  }
  void load();
  rt.resize(size);
  const go = () => {
    if (state === "run") return;
    state = "run";
    t = 0;
  };
  rt.on(cv, "click", go);
  rt.on<KeyboardEvent>(cv, "keydown", (e) => (e.key === "Enter" || e.key === " ") && go());
  cv.tabIndex = 0;

  rt.raf((_t, dt) => {
    if (!layers.length) return;
    if (state === "hold") {
      t += dt;
      if (o.loop && !rt.reduced && t > o.hold) go();
    } else {
      t += dt;
      if (t >= o.duration * 0.7 + tileDur()) {
        idx++;
        prep();
        state = "hold";
        t = 0;
      }
    }
    const [A, B] = layers;
    const dw = cv.width;
    const dh = cv.height;
    ctx.fillStyle = o.background;
    ctx.fillRect(0, 0, dw, dh);
    const cols = o.cols;
    const tw = dw / cols;
    const th = dh / rows;
    const g = o.gap * dpr;
    const run = state === "run";
    const spread = o.duration;
    for (let i = 0; i < cols * rows; i++) {
      const cx = i % cols;
      const cy = Math.floor(i / cols);
      const x = cx * tw;
      const y = cy * th;
      const k = run ? clamp((t - delays[i] * spread * 0.7) / tileDur()) : 0;
      const e = ease.inOut(k);
      const rx = x + g / 2;
      const ry = y + g / 2;
      const rw = tw - g;
      const rh = th - g;
      if (k <= 0) {
        ctx.drawImage(A, x, y, tw, th, rx, ry, rw, rh);
      } else if (k >= 1) {
        ctx.drawImage(B, x, y, tw, th, rx, ry, rw, rh);
      } else if (o.style === "scale") {
        ctx.drawImage(A, x, y, tw, th, rx, ry, rw, rh);
        const s = e;
        ctx.drawImage(B, x, y, tw, th, rx + (rw * (1 - s)) / 2, ry + (rh * (1 - s)) / 2, rw * s, rh * s);
      } else if (o.style === "slide") {
        ctx.drawImage(A, x, y, tw, th, rx, ry, rw, rh);
        ctx.save();
        ctx.beginPath();
        ctx.rect(rx, ry, rw, rh);
        ctx.clip();
        ctx.drawImage(B, x, y, tw, th, rx, ry + rh * (1 - e), rw, rh);
        ctx.restore();
      } else if (o.style === "wipe") {
        ctx.drawImage(A, x, y, tw, th, rx, ry, rw, rh);
        ctx.drawImage(B, x, y, tw * e, th, rx, ry, rw * e, rh);
      } else {
        const src = e < 0.5 ? A : B;
        const s = Math.abs(Math.cos(e * Math.PI));
        ctx.drawImage(src, x, y, tw, th, rx, ry + (rh * (1 - s)) / 2, rw, Math.max(0.5, rh * s));
      }
    }
  });
  // each tile animates for this long; the whole sweep is delays * 0.7 * duration plus one tile time
  function tileDur() {
    return Math.max(0.25, o.duration * 0.3);
  }

  return rt.handle<Options>({
    update(n) {
      const reload = n.images !== undefined;
      const reorder = n.cols !== undefined || n.pattern !== undefined;
      o = { ...o, ...n };
      if (reorder) order();
      if (reload) void load();
      rt.invalidate();
    },
    replay() {
      state = "hold";
      t = 0;
      go();
    },
  });
}
