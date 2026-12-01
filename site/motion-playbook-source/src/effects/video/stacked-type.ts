/**
 * Stacked & layered typography reveal (DOM).
 * Giant lines of type slide up out of masks one after another. Behind the solid line sit offset outline
 * copies that drift on their own orbits (layered type). The sequence holds, exits and loops.
 */
import { clamp, createRuntime, defaultsOf, ease, type Handle, type ParamDef } from "../_lib/runtime";

export const params: ParamDef[] = [
  { key: "text", label: "Lines (separate with /)", type: "text", default: "Make / things / move" },
  { key: "layers", label: "Outline layers", type: "range", min: 0, max: 6, step: 1, default: 3 },
  { key: "offset", label: "Layer offset (px)", type: "range", min: 0, max: 24, step: 1, default: 9 },
  { key: "stagger", label: "Stagger (s)", type: "range", min: 0.05, max: 0.6, step: 0.01, default: 0.18 },
  { key: "hold", label: "Hold (s)", type: "range", min: 0.5, max: 5, step: 0.1, default: 1.8 },
  { key: "loop", label: "Loop", type: "bool", default: true },
  { key: "ink", label: "Ink", type: "color", default: "#f4f1e8" },
  { key: "accent", label: "Outline colour", type: "color", default: "#ff5a36" },
  { key: "background", label: "Background", type: "color", default: "#121110" },
];
export interface Options {
  text: string;
  layers: number;
  offset: number;
  stagger: number;
  hold: number;
  loop: boolean;
  ink: string;
  accent: string;
  background: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `
.pb-st{position:absolute;inset:0;display:grid;place-content:center;justify-items:start;padding:4%;box-sizing:border-box;overflow:hidden;font-family:"Instrument Serif",Georgia,serif}
.pb-st .ln{position:relative;overflow:hidden;line-height:.92;padding:.04em .08em .1em;margin:-.02em 0}
.pb-st .ln.free{overflow:visible}
.pb-st .in{position:relative;display:block;white-space:nowrap;will-change:transform;font-size:var(--fs,80px);letter-spacing:-.035em}
.pb-st .ghost{position:absolute;left:0;top:0;color:transparent;-webkit-text-stroke:1.2px var(--ac);pointer-events:none;will-change:transform}
.pb-st .main{position:relative;color:var(--ink)}
`;

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-stacked-type", css);
  let o: Options = { ...defaults, ...options };
  const root = host.ownerDocument.createElement("div");
  root.className = "pb-st";
  host.appendChild(root);
  rt.onDestroy(() => root.remove());
  let lines: { ln: HTMLElement; inn: HTMLElement; ghosts: HTMLElement[] }[] = [];

  function fit() {
    const parts = o.text.split("/").map((s) => s.trim()).filter(Boolean);
    const longest = Math.max(4, ...parts.map((s) => s.length));
    const fs = Math.min((root.clientWidth * 0.86) / (longest * 0.5), (root.clientHeight * 0.86) / (parts.length * 0.95));
    root.style.setProperty("--fs", `${Math.max(24, fs).toFixed(1)}px`);
  }
  function build() {
    root.replaceChildren();
    root.style.background = o.background;
    root.style.setProperty("--ink", o.ink);
    root.style.setProperty("--ac", o.accent);
    const parts = o.text.split("/").map((s) => s.trim()).filter(Boolean);
    lines = parts.map((txt) => {
      const ln = host.ownerDocument.createElement("div");
      ln.className = "ln";
      const inn = host.ownerDocument.createElement("span");
      inn.className = "in";
      const ghosts: HTMLElement[] = [];
      for (let i = 0; i < o.layers; i++) {
        const g = host.ownerDocument.createElement("span");
        g.className = "ghost";
        g.setAttribute("aria-hidden", "true");
        g.textContent = txt;
        g.style.opacity = String(0.85 - (i / Math.max(1, o.layers)) * 0.55);
        inn.appendChild(g);
        ghosts.push(g);
      }
      const m = host.ownerDocument.createElement("span");
      m.className = "main";
      m.textContent = txt;
      inn.appendChild(m);
      ln.appendChild(inn);
      root.appendChild(ln);
      return { ln, inn, ghosts };
    });
    fit();
    rt.resetClock();
    rt.invalidate();
  }
  build();
  rt.resize(fit);

  rt.raf((t) => {
    const n = lines.length;
    const inDur = 0.9;
    const outDur = 0.6;
    const total = (n - 1) * o.stagger + inDur + o.hold + (n - 1) * o.stagger + outDur;
    const tt = rt.reduced ? (n - 1) * o.stagger + inDur + 0.1 : o.loop ? t % (total + 0.4) : Math.min(t, (n - 1) * o.stagger + inDur + 0.01);
    lines.forEach((l, i) => {
      const e = clamp((tt - i * o.stagger) / inDur);
      const outStart = (n - 1) * o.stagger + inDur + o.hold + i * o.stagger;
      const x = o.loop ? clamp((tt - outStart) / outDur) : 0;
      const y = x > 0 ? -ease.inOut(x) * 110 : (1 - ease.expo(e)) * 110;
      l.inn.style.transform = `translate3d(0,${y.toFixed(2)}%,0)`;
      l.ln.classList.toggle("free", e >= 1 && x === 0);
      // the layered copies settle into an offset stack and keep breathing around it
      const settle = ease.out(clamp((tt - i * o.stagger - 0.3) / 1.1));
      l.ghosts.forEach((g, k) => {
        const d = (k + 1) * o.offset * settle;
        const ph = t * 0.7 + k * 0.9 + i * 0.4;
        const mv = rt.reduced ? 0 : 1;
        g.style.transform = `translate3d(${(d * (0.7 + 0.3 * Math.cos(ph)) * mv + d * 0.3 * (1 - mv)).toFixed(2)}px,${(d * (0.7 + 0.3 * Math.sin(ph)) * mv + d * 0.3 * (1 - mv)).toFixed(2)}px,0)`;
      });
    });
  });

  return rt.handle<Options>({
    update(next) {
      const rebuild = next.text !== undefined || next.layers !== undefined;
      o = { ...o, ...next };
      root.style.background = o.background;
      root.style.setProperty("--ink", o.ink);
      root.style.setProperty("--ac", o.accent);
      if (rebuild) build();
    },
    replay() {
      rt.resetClock();
    },
  });
}
