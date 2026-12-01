/**
 * Pixel mosaic animation (Canvas 2D).
 * The picture is built from macro-cells whose pixel size changes independently. "resolve" sweeps the picture
 * from chunky blocks to sharp and back to the next photo; "hover" pixelates around the pointer; "wave" rolls a
 * band of coarse pixels across.
 */
import { clamp, createRuntime, defaultsOf, ease, lerp, type Handle, type ParamDef } from "../_lib/runtime";
import { resolveImages } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "mode", label: "Mode", type: "select", options: ["resolve", "hover", "wave"], default: "resolve" },
  { key: "cell", label: "Macro-cell (px)", type: "range", min: 24, max: 120, step: 4, default: 56 },
  { key: "block", label: "Largest pixel (px)", type: "range", min: 6, max: 64, step: 1, default: 28 },
  { key: "radius", label: "Pointer radius (hover)", type: "range", min: 0.1, max: 0.6, step: 0.01, default: 0.28 },
  { key: "speed", label: "Speed", type: "range", min: 0.3, max: 3, step: 0.05, default: 1 },
];
export interface Options {
  mode: "resolve" | "hover" | "wave";
  cell: number;
  block: number;
  radius: number;
  speed: number;
  /** Optional image URLs. Defaults to generated pictures. */
  images?: string[];
}
export const defaults = defaultsOf<Options>(params);
export const css = ".pb-pm{position:absolute;inset:0;width:100%;height:100%;display:block;image-rendering:pixelated}";

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-pixel-mosaic", css);
  let o: Options = { ...defaults, ...options };
  const cv = host.ownerDocument.createElement("canvas");
  cv.className = "pb-pm";
  cv.setAttribute("role", "img");
  cv.setAttribute("aria-label", "Photograph resolving from large pixels to a sharp image");
  host.appendChild(cv);
  rt.onDestroy(() => cv.remove());
  const ctx = cv.getContext("2d")!;
  const tmp = host.ownerDocument.createElement("canvas");
  const tctx = tmp.getContext("2d")!;
  let imgs: HTMLCanvasElement[] = [];
  let srcs: TexImageSource[] = [];
  let W = 1;
  let H = 1;
  let idx = 0;
  let phase = 0; // seconds in the current picture
  const mouse = { x: -1, y: -1, on: false };
  let gen = 0;

  function fitImages() {
    imgs = srcs.map((s) => {
      const c = host.ownerDocument.createElement("canvas");
      c.width = W;
      c.height = H;
      const x = c.getContext("2d")!;
      const sw = (s as HTMLCanvasElement).width || (s as HTMLImageElement).naturalWidth || 1;
      const sh = (s as HTMLCanvasElement).height || (s as HTMLImageElement).naturalHeight || 1;
      const k = Math.max(W / sw, H / sh);
      x.drawImage(s as CanvasImageSource, (W - sw * k) / 2, (H - sh * k) / 2, sw * k, sh * k);
      return c;
    });
  }
  async function load() {
    const mine = ++gen;
    const r = await resolveImages(o.images, 3, 1024, 680, 120);
    if (mine !== gen) return;
    srcs = r;
    fitImages();
    rt.invalidate();
  }
  void load();
  rt.resize((w, h) => {
    W = Math.max(1, Math.round(w));
    H = Math.max(1, Math.round(h));
    cv.width = W;
    cv.height = H;
    fitImages();
    rt.invalidate();
  });
  rt.on<PointerEvent>(cv, "pointermove", (e) => {
    const b = cv.getBoundingClientRect();
    mouse.x = (e.clientX - b.left) / b.width;
    mouse.y = (e.clientY - b.top) / b.height;
    mouse.on = true;
    rt.invalidate();
  });
  rt.on(cv, "pointerleave", () => (mouse.on = false));

  /** Pixel size in px for the macro-cell centred at (u, v) in 0..1, 1 = sharp. */
  function blockAt(u: number, v: number, t: number): number {
    const B = o.block;
    if (o.mode === "hover") {
      if (!mouse.on) return 1;
      const d = Math.hypot((u - mouse.x) * (W / H), v - mouse.y);
      return lerp(1, B, clamp(1 - d / o.radius) ** 1.5);
    }
    if (o.mode === "wave") {
      const x = (u * 1.2 + v * 0.35 - t * 0.35 * o.speed) % 1.6;
      const band = clamp(1 - Math.abs(x - 0.6) / 0.35);
      return lerp(1, B, band * band * (3 - 2 * band));
    }
    // resolve: each cycle starts fully pixelated, sweeps diagonally to sharp, holds, then pixelates again so the
    // picture swap at the cycle boundary is hidden.
    const cyc = 5 / o.speed;
    const k = (t % cyc) / cyc;
    const d = (u + v) * 0.5;
    const resolve = clamp((k - d * 0.25) / 0.35);
    const start = 0.6 + d * 0.12;
    const pixelate = clamp((k - start) / (1 - start));
    return lerp(1, B, Math.max(1 - ease.inOut(resolve), ease.inOut(pixelate)));
  }

  rt.raf((_t, dt) => {
    if (!imgs.length) return;
    phase += dt;
    const cyc = 5 / o.speed;
    const sw = o.mode === "resolve" ? Math.floor(phase / cyc) : 0;
    const cur = imgs[(idx + sw) % imgs.length];
    const t = rt.reduced ? 99 : phase;
    const cs = o.cell;
    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < H; y += cs) {
      for (let x = 0; x < W; x += cs) {
        const w = Math.min(cs, W - x);
        const h = Math.min(cs, H - y);
        const b = blockAt((x + w / 2) / W, (y + h / 2) / H, t);
        const px = Math.max(1, Math.round(b));
        if (px <= 1.2) {
          ctx.drawImage(cur, x, y, w, h, x, y, w, h);
        } else {
          const sw2 = Math.max(1, Math.round(w / px));
          const sh2 = Math.max(1, Math.round(h / px));
          if (tmp.width < sw2 || tmp.height < sh2) {
            tmp.width = Math.max(tmp.width, sw2);
            tmp.height = Math.max(tmp.height, sh2);
          }
          tctx.imageSmoothingEnabled = true;
          tctx.clearRect(0, 0, tmp.width, tmp.height);
          tctx.drawImage(cur, x, y, w, h, 0, 0, sw2, sh2);
          ctx.drawImage(tmp, 0, 0, sw2, sh2, x, y, w, h);
        }
      }
    }
  });

  return rt.handle<Options>({
    update(n) {
      const reload = n.images !== undefined;
      o = { ...o, ...n };
      if (reload) void load();
      rt.invalidate();
    },
    replay() {
      phase = 0;
      idx = 0;
    },
  });
}
