/**
 * Image mask reveal & layered image transition (DOM, clip-path).
 * Picture B is revealed over picture A through a moving mask: circle, wipe, diagonal or blinds. "layers" stacks
 * coloured sheets between the two pictures that sweep through one after another like theatre curtains.
 */
import { clamp, createRuntime, defaultsOf, ease, type Handle, type ParamDef } from "../_lib/runtime";
import { resolveImages } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "shape", label: "Mask", type: "select", options: ["circle", "wipe", "diagonal", "blinds", "layers"], default: "circle" },
  { key: "duration", label: "Duration (s)", type: "range", min: 0.4, max: 2.5, step: 0.05, default: 1.1 },
  { key: "hold", label: "Hold (s)", type: "range", min: 0.4, max: 5, step: 0.1, default: 1.5 },
  { key: "blinds", label: "Blinds / layers", type: "range", min: 3, max: 12, step: 1, default: 6 },
  { key: "loop", label: "Loop", type: "bool", default: true },
  { key: "tint", label: "Layer colour", type: "color", default: "#ff5a36" },
];
export interface Options {
  shape: "circle" | "wipe" | "diagonal" | "blinds" | "layers";
  duration: number;
  hold: number;
  blinds: number;
  loop: boolean;
  tint: string;
  /** Optional image URLs. Defaults to generated pictures. */
  images?: string[];
}
export const defaults = defaultsOf<Options>(params);
export const css = `
.pb-mr{position:absolute;inset:0;overflow:hidden;cursor:pointer;background:#111}
.pb-mr .l{position:absolute;inset:0;will-change:clip-path}
.pb-mr canvas{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:cover}
.pb-mr .w{position:absolute;inset:0}
`;

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-mask-reveal", css);
  let o: Options = { ...defaults, ...options };
  const root = host.ownerDocument.createElement("div");
  root.className = "pb-mr";
  root.tabIndex = 0;
  root.setAttribute("role", "img");
  root.setAttribute("aria-label", "Two pictures revealed through a moving mask. Click or press Enter to play.");
  host.appendChild(root);
  rt.onDestroy(() => root.remove());
  let srcs: TexImageSource[] = [];
  let idx = 0;
  let t = 0;
  let running = false;
  let gen = 0;
  let base: HTMLElement;
  let strips: HTMLElement[] = [];
  let sheets: HTMLElement[] = [];

  const paint = (cv: HTMLCanvasElement, s: TexImageSource) => {
    const w = (s as HTMLCanvasElement).width || 1;
    const h = (s as HTMLCanvasElement).height || 1;
    cv.width = w;
    cv.height = h;
    cv.getContext("2d")!.drawImage(s as CanvasImageSource, 0, 0);
  };
  function build() {
    root.replaceChildren();
    strips = [];
    sheets = [];
    if (!srcs.length) return;
    const a = srcs[idx % srcs.length];
    const b = srcs[(idx + 1) % srcs.length];
    base = host.ownerDocument.createElement("div");
    base.className = "l";
    const ca = host.ownerDocument.createElement("canvas");
    paint(ca, a);
    base.appendChild(ca);
    root.appendChild(base);
    if (o.shape === "layers") {
      for (let i = 0; i < o.blinds; i++) {
        const sh = host.ownerDocument.createElement("div");
        sh.className = "l";
        const k = i / Math.max(1, o.blinds - 1);
        sh.style.background = `color-mix(in srgb, ${o.tint} ${Math.round(100 - k * 70)}%, #1a1814)`;
        root.appendChild(sh);
        sheets.push(sh);
      }
    }
    if (o.shape === "blinds") {
      for (let i = 0; i < o.blinds; i++) {
        const s = host.ownerDocument.createElement("div");
        s.className = "l";
        const cb = host.ownerDocument.createElement("canvas");
        paint(cb, b);
        s.appendChild(cb);
        root.appendChild(s);
        strips.push(s);
      }
    } else {
      const top = host.ownerDocument.createElement("div");
      top.className = "l";
      const cb = host.ownerDocument.createElement("canvas");
      paint(cb, b);
      top.appendChild(cb);
      root.appendChild(top);
      strips.push(top);
    }
    apply(0);
  }
  /** Set every mask for progress p in 0..1. */
  function apply(p: number) {
    const e = ease.inOut(p);
    if (o.shape === "circle") {
      strips[0].style.clipPath = `circle(${(e * 78).toFixed(2)}% at 50% 50%)`;
    } else if (o.shape === "wipe") {
      strips[0].style.clipPath = `inset(0 ${((1 - e) * 100).toFixed(2)}% 0 0)`;
    } else if (o.shape === "diagonal") {
      const x = -30 + e * 160; // sweep a slanted edge across the frame
      strips[0].style.clipPath = `polygon(0 0, ${(x + 30).toFixed(2)}% 0, ${x.toFixed(2)}% 100%, 0 100%)`;
    } else if (o.shape === "blinds") {
      const n = strips.length;
      strips.forEach((s, i) => {
        const k = clamp(p * 1.4 - (i / n) * 0.4);
        const kk = ease.inOut(k);
        const top = (i / n) * 100;
        const bot = ((i + 1) / n) * 100;
        const mid = (top + bot) / 2;
        const half = ((bot - top) / 2 + 0.05) * kk;
        s.style.clipPath = `polygon(0 ${(mid - half).toFixed(3)}%, 100% ${(mid - half).toFixed(3)}%, 100% ${(mid + half).toFixed(3)}%, 0 ${(mid + half).toFixed(3)}%)`;
      });
    } else {
      // layers: each sheet enters from the left and leaves to the right, B appears behind the last one
      const n = sheets.length;
      sheets.forEach((s, i) => {
        const start = (i / (n + 1)) * 0.7;
        const k = clamp((p - start) / 0.45);
        const kk = ease.inOut(k);
        const l = k < 0.5 ? 0 : (kk - 0.5) * 2 * 100;
        const r = k < 0.5 ? (1 - kk * 2) * 100 : 0;
        s.style.clipPath = `inset(0 ${r.toFixed(2)}% 0 ${l.toFixed(2)}%)`;
      });
      strips[0].style.clipPath = `inset(0 0 0 0)`;
      strips[0].style.opacity = String(clamp((p - 0.35) / 0.4));
    }
  }
  async function load() {
    const mine = ++gen;
    const r = await resolveImages(o.images, 4, 1024, 680, 110);
    if (mine !== gen) return;
    srcs = r;
    idx = 0;
    build();
    rt.invalidate();
  }
  void load();
  const go = () => {
    if (running) return;
    running = true;
    t = 0;
  };
  rt.on(root, "click", go);
  rt.on<KeyboardEvent>(root, "keydown", (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), go()));

  let idle = 0;
  rt.raf((_t, dt) => {
    if (!srcs.length) return;
    if (!running) {
      idle += dt;
      if (o.loop && !rt.reduced && idle > o.hold) {
        idle = 0;
        go();
      }
      return;
    }
    t += dt;
    const p = clamp(t / o.duration);
    apply(p);
    if (p >= 1) {
      running = false;
      idle = 0;
      idx++;
      build();
    }
  });

  return rt.handle<Options>({
    update(n) {
      const reload = n.images !== undefined;
      const rebuild = n.shape !== undefined || n.blinds !== undefined || n.tint !== undefined;
      o = { ...o, ...n };
      if (reload) void load();
      else if (rebuild) build();
    },
    replay() {
      running = false;
      idle = 0;
      build();
      go();
    },
  });
}
