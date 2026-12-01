/**
 * Retro CRT computer showcase with a screen-within-screen transition (Canvas 2D + CSS).
 * A beige monitor boots, types a few lines, then the camera pushes straight into the glass until the screen
 * fills the frame and a modern interface takes over, before pulling back out for the next loop.
 */
import { clamp, createRuntime, defaultsOf, ease, lerp, type Handle, type ParamDef } from "../_lib/runtime";

export const params: ParamDef[] = [
  { key: "phosphor", label: "Phosphor", type: "select", options: ["green", "amber", "white"], default: "green" },
  { key: "scanlines", label: "Scanlines", type: "range", min: 0, max: 1, step: 0.05, default: 0.5 },
  { key: "curve", label: "Glass curvature", type: "range", min: 0, max: 1, step: 0.05, default: 0.5 },
  { key: "zoom", label: "Push into screen", type: "bool", default: true },
  { key: "boot", label: "Boot text (lines separated by /)", type: "text", default: "BIOS v1.02 / MEMORY OK / LOADING PLAYBOOK... / READY_" },
  { key: "speed", label: "Speed", type: "range", min: 0.4, max: 2.5, step: 0.05, default: 1 },
  { key: "body", label: "Case colour", type: "color", default: "#d8d0bd" },
  { key: "background", label: "Room", type: "color", default: "#2a2622" },
];
export interface Options {
  phosphor: "green" | "amber" | "white";
  scanlines: number;
  curve: number;
  zoom: boolean;
  boot: string;
  speed: number;
  body: string;
  background: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `
.pb-crt{position:absolute;inset:0;overflow:hidden;display:grid;place-items:center;container-type:size}
.pb-crt .rig{position:relative;width:min(80cqw,90cqh*1.18);aspect-ratio:1.18;will-change:transform}
.pb-crt .case{position:absolute;inset:0;border-radius:6% / 7%;box-shadow:inset 0 -6px 0 rgba(0,0,0,.15),inset 0 3px 0 rgba(255,255,255,.35),0 30px 60px rgba(0,0,0,.45)}
.pb-crt .bezel{position:absolute;left:9%;right:9%;top:8%;bottom:20%;border-radius:5%;background:#15130f;box-shadow:inset 0 0 0 3px rgba(0,0,0,.4),0 2px 0 rgba(255,255,255,.3)}
.pb-crt .glass{position:absolute;left:11%;right:11%;top:11%;bottom:23%;overflow:hidden;background:#000}
.pb-crt .glass canvas{width:100%;height:100%;display:block;image-rendering:pixelated}
.pb-crt .shine{position:absolute;inset:0;pointer-events:none;background:radial-gradient(120% 90% at 30% 15%,rgba(255,255,255,.16),transparent 45%),radial-gradient(130% 120% at 50% 50%,transparent 55%,rgba(0,0,0,.55))}
.pb-crt .vents{position:absolute;left:12%;bottom:6.5%;width:30%;height:5%;background:repeating-linear-gradient(90deg,rgba(0,0,0,.28) 0 3px,transparent 3px 8px);border-radius:2px}
.pb-crt .led{position:absolute;right:12%;bottom:8%;width:2.2%;aspect-ratio:1;border-radius:50%;background:var(--led);box-shadow:0 0 8px var(--led)}
.pb-crt .slot{position:absolute;right:20%;bottom:7%;width:14%;height:2.5%;background:rgba(0,0,0,.35);border-radius:2px}
`;
const INK = { green: ["#6dff8c", "#0b2a12"], amber: ["#ffb347", "#2a1a05"], white: ["#e8f1ff", "#10151c"] } as const;

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-crt-showcase", css);
  let o: Options = { ...defaults, ...options };
  const root = host.ownerDocument.createElement("div");
  root.className = "pb-crt";
  root.setAttribute("role", "img");
  root.setAttribute("aria-label", "A retro computer boots up, then the view pushes into its screen");
  root.innerHTML = `<div class="rig"><div class="case"></div><div class="bezel"></div><div class="glass"><canvas width="320" height="240"></canvas><div class="shine"></div></div><div class="vents"></div><div class="slot"></div><div class="led"></div></div>`;
  host.appendChild(root);
  rt.onDestroy(() => root.remove());
  const rig = root.querySelector<HTMLElement>(".rig")!;
  const glass = root.querySelector<HTMLElement>(".glass")!;
  const cv = root.querySelector<HTMLCanvasElement>("canvas")!;
  const ctx = cv.getContext("2d")!;
  const caseEl = root.querySelector<HTMLElement>(".case")!;
  const style = () => {
    caseEl.style.background = `linear-gradient(180deg, color-mix(in srgb, ${o.body} 100%, #fff 12%), ${o.body})`;
    root.style.background = `radial-gradient(90% 80% at 50% 40%, color-mix(in srgb, ${o.background} 100%, #fff 8%), ${o.background})`;
  };
  style();

  function screen(t: number, lit: number, ui: number) {
    const w = 320;
    const h = 240;
    const [fg, bg] = INK[o.phosphor];
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    const lines = o.boot.split("/").map((s) => s.trim());
    ctx.font = "16px 'Geist Mono',ui-monospace,monospace";
    ctx.textBaseline = "top";
    ctx.fillStyle = fg;
    ctx.shadowColor = fg;
    ctx.shadowBlur = 6;
    let chars = Math.max(0, (t - 0.6) * 22 * o.speed);
    lines.forEach((ln, i) => {
      const n = Math.min(ln.length, Math.floor(chars));
      chars -= ln.length + 4;
      if (n <= 0 && i > 0) return;
      const blink = i === lines.length - 1 && Math.floor(t * 2) % 2 === 0 && n >= ln.length;
      ctx.fillText(ln.slice(0, n) + (blink ? "█" : ""), 14, 16 + i * 24);
    });
    ctx.shadowBlur = 0;
    if (ui > 0) {
      // the modern interface seen once the screen fills the frame
      ctx.globalAlpha = ui;
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#f7f4ec");
      g.addColorStop(1, "#dfe7f2");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#16150f";
      ctx.font = "34px 'Instrument Serif',Georgia,serif";
      ctx.fillText("Hello, world.", 18, 78);
      ctx.fillStyle = "#ff5a36";
      ctx.fillRect(18, 128, 88, 24);
      ctx.fillStyle = "#fff";
      ctx.font = "11px 'Geist',Arial,sans-serif";
      ctx.fillText("GET STARTED", 28, 134);
      ctx.fillStyle = "rgba(0,0,0,.12)";
      ctx.fillRect(18, 100, 160, 4);
      ctx.globalAlpha = 1;
    }
    // scanlines and flicker are drawn into the pixels so they survive scaling
    if (o.scanlines > 0) {
      ctx.fillStyle = `rgba(0,0,0,${(0.28 * o.scanlines).toFixed(3)})`;
      for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
    }
    if (lit < 1) {
      ctx.fillStyle = `rgba(0,0,0,${(1 - lit).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }
    if (!rt.reduced) {
      ctx.fillStyle = `rgba(255,255,255,${(0.015 + Math.random() * 0.02).toFixed(3)})`;
      ctx.fillRect(0, (t * 90) % h, w, 14);
    }
  }

  rt.raf((t0) => {
    const t = t0 * o.speed;
    const loop = o.zoom ? 13 : 8;
    const tt = rt.reduced ? 4 : t % loop;
    const lit = ease.out(clamp((tt - 0.2) / 0.5));
    let k = 0; // 0 = whole computer, 1 = screen fills the frame
    if (o.zoom && !rt.reduced) {
      const into = clamp((tt - 6.5) / 2.2);
      const back = clamp((tt - 11) / 1.8);
      k = ease.inOut(into) * (1 - ease.inOut(back));
    }
    const ui = o.zoom && !rt.reduced ? clamp((k - 0.8) / 0.2) : 0;
    screen(tt, lit, ui);
    // push in: scale the rig so the glass rectangle exactly covers the stage
    const sw = root.clientWidth;
    const sh = root.clientHeight;
    const gw = glass.offsetWidth;
    const gh = glass.offsetHeight;
    const full = Math.max(sw / gw, sh / gh) * 1.02;
    const scale = lerp(1, full, k);
    const gx = glass.offsetLeft + gw / 2 - rig.offsetWidth / 2;
    const gy = glass.offsetTop + gh / 2 - rig.offsetHeight / 2;
    rig.style.transform = `translate(${(-gx * k * scale).toFixed(1)}px,${(-gy * k * scale).toFixed(1)}px) scale(${scale.toFixed(4)})`;
    glass.style.borderRadius = `${(o.curve * 9 * (1 - k)).toFixed(1)}% / ${(o.curve * 12 * (1 - k)).toFixed(1)}%`;
    root.style.setProperty("--led", lit > 0.5 ? "#7dff9b" : "#401010");
  });

  return rt.handle<Options>({
    update(n) {
      o = { ...o, ...n };
      style();
      rt.invalidate();
    },
    replay() {
      rt.resetClock();
    },
  });
}
