/**
 * Animated sunburst with logo scale reveal (Canvas 2D + DOM).
 * Alternating rays rotate and pulse behind a wordmark that scales up from nothing with an overshoot, holds, then
 * folds away so the sequence can play again. Burst, rings and rays styles are available.
 */
import { clamp, createRuntime, defaultsOf, ease, type Handle, type ParamDef } from "../_lib/runtime";

export const params: ParamDef[] = [
  { key: "style", label: "Burst style", type: "select", options: ["rays", "starburst", "rings"], default: "rays" },
  { key: "rays", label: "Rays", type: "range", min: 6, max: 48, step: 2, default: 24 },
  { key: "spin", label: "Rotation speed", type: "range", min: -1.5, max: 1.5, step: 0.05, default: 0.25 },
  { key: "pulse", label: "Pulse", type: "range", min: 0, max: 1, step: 0.05, default: 0.5 },
  { key: "logo", label: "Wordmark", type: "text", default: "Orbit" },
  { key: "hold", label: "Hold logo (s)", type: "range", min: 0.5, max: 5, step: 0.1, default: 2 },
  { key: "loop", label: "Loop", type: "bool", default: true },
  { key: "colorA", label: "Ray colour A", type: "color", default: "#ffb800" },
  { key: "colorB", label: "Ray colour B", type: "color", default: "#ff5a36" },
  { key: "ink", label: "Wordmark colour", type: "color", default: "#fffaf0" },
];
export interface Options {
  style: "rays" | "starburst" | "rings";
  rays: number;
  spin: number;
  pulse: number;
  logo: string;
  hold: number;
  loop: boolean;
  colorA: string;
  colorB: string;
  ink: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `
.pb-sb{position:absolute;inset:0;overflow:hidden}
.pb-sb canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.pb-sb .logo{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none}
.pb-sb .logo span{display:block;font:400 clamp(48px,16vw,210px)/1 "Instrument Serif",Georgia,serif;letter-spacing:-.03em;text-shadow:0 .03em 0 rgba(0,0,0,.18),0 .08em .3em rgba(0,0,0,.25);will-change:transform}
`;

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-sunburst-logo", css);
  let o: Options = { ...defaults, ...options };
  const root = host.ownerDocument.createElement("div");
  root.className = "pb-sb";
  const cv = host.ownerDocument.createElement("canvas");
  cv.setAttribute("aria-hidden", "true");
  const logo = host.ownerDocument.createElement("div");
  logo.className = "logo";
  const word = host.ownerDocument.createElement("span");
  logo.appendChild(word);
  root.append(cv, logo);
  host.appendChild(root);
  rt.onDestroy(() => root.remove());
  const ctx = cv.getContext("2d")!;
  let W = 1;
  let H = 1;
  let dpr = 1;
  const apply = () => {
    word.textContent = o.logo;
    word.style.color = o.ink;
  };
  apply();
  rt.resize((w, h) => {
    dpr = Math.min(2, host.ownerDocument.defaultView?.devicePixelRatio ?? 1);
    W = w;
    H = h;
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    rt.invalidate();
  });

  rt.raf((t) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // timeline: burst grows 0.9 s, logo pops 0.8 s after 0.3 s, hold, fold away 0.6 s, short gap
    const grow = 0.9;
    const pop = 0.8;
    const out = 0.6;
    const total = 0.3 + pop + o.hold + out + 0.5;
    const tt = rt.reduced ? 0.3 + pop + 0.2 : o.loop ? t % total : Math.min(t, 0.3 + pop + 0.01);
    const burst = ease.out(clamp(tt / grow)) * (1 - ease.inOut(clamp((tt - (0.3 + pop + o.hold)) / out)));
    const pk = clamp((tt - 0.3) / pop);
    const scale = (pk < 1 ? ease.back(pk) : 1) * (1 - ease.inOut(clamp((tt - (0.3 + pop + o.hold)) / out)));
    word.style.transform = `scale(${Math.max(0.0001, scale).toFixed(4)}) rotate(${((1 - clamp(pk)) * -8).toFixed(2)}deg)`;

    const cx = W / 2;
    const cy = H / 2;
    const R = Math.hypot(W, H) * 0.62 * burst;
    const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.7);
    bg.addColorStop(0, o.colorA);
    bg.addColorStop(1, o.colorB);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    if (burst <= 0.001) return;
    const spin = t * o.spin;
    const n = o.rays;
    const pulse = 1 + Math.sin(t * 3) * 0.04 * o.pulse * 4;
    ctx.save();
    ctx.translate(cx, cy);
    if (o.style === "rings") {
      for (let i = 7; i > 0; i--) {
        const rr = R * (i / 7) * (1 + Math.sin(t * 2 - i * 0.7) * 0.05 * o.pulse * 2);
        ctx.fillStyle = i % 2 ? "rgba(255,255,255,.16)" : "rgba(0,0,0,.1)";
        ctx.beginPath();
        ctx.arc(0, 0, rr, 0, 6.2832);
        ctx.fill();
      }
    } else {
      ctx.rotate(spin);
      const step = (Math.PI * 2) / n;
      for (let i = 0; i < n; i += 2) {
        const a0 = i * step;
        const len = R * pulse * (o.style === "starburst" ? 0.7 + 0.3 * Math.sin(t * 2.2 + i) * o.pulse + (i % 4 === 0 ? 0.25 : 0) : 1);
        ctx.fillStyle = "rgba(255,255,255,.2)";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, len, a0, a0 + step);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
    // soft centre glow so the wordmark stays legible
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(W, H) * 0.5 * burst);
    g.addColorStop(0, "rgba(255,255,255,.35)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  });

  return rt.handle<Options>({
    update(n) {
      o = { ...o, ...n };
      apply();
      rt.invalidate();
    },
    replay() {
      rt.resetClock();
    },
  });
}
