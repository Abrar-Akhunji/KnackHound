/**
 * Kinetic / oversized / stretched typography (DOM + transforms only).
 * Each word is fitted to the full width of its container, every letter is its own transformed box,
 * and the letters wave, stretch or swing with a phase offset. The pointer adds local stretch.
 */
import { clamp, createRuntime, defaultsOf, ease, type Handle, type ParamDef } from "../_lib/runtime";

export const params: ParamDef[] = [
  { key: "text", label: "Text (use | for line breaks)", type: "text", default: "KINETIC TYPE" },
  { key: "mode", label: "Motion", type: "select", options: ["wave", "stretch", "swing"], default: "stretch" },
  { key: "amount", label: "Amount", type: "range", min: 0, max: 1, step: 0.01, default: 0.6 },
  { key: "speed", label: "Speed", type: "range", min: 0.1, max: 3, step: 0.05, default: 1 },
  { key: "stagger", label: "Letter offset", type: "range", min: 0, max: 1.5, step: 0.05, default: 0.45 },
  { key: "pointer", label: "Pointer influence", type: "range", min: 0, max: 1, step: 0.05, default: 0.8 },
  { key: "weight", label: "Font weight", type: "range", min: 300, max: 900, step: 100, default: 800 },
  { key: "color", label: "Ink", type: "color", default: "#111111" },
  { key: "paper", label: "Paper", type: "color", default: "#f2efe6" },
  { key: "accent", label: "Accent letter", type: "color", default: "#e2582d" },
];
export interface Options {
  text: string;
  mode: "wave" | "stretch" | "swing";
  amount: number;
  speed: number;
  stagger: number;
  pointer: number;
  weight: number;
  color: string;
  paper: string;
  accent: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `
.pb-kt{position:relative;width:100%;height:100%;display:flex;flex-direction:column;justify-content:center;align-items:center;overflow:hidden;font-family:"Geist",ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;user-select:none;touch-action:pan-y}
.pb-kt .ln{display:block;white-space:nowrap;line-height:.9;padding:.06em .02em .02em;overflow:hidden}
.pb-kt .ln.free{overflow:visible}
.pb-kt .ch{display:inline-block;transform-origin:50% 100%;will-change:transform}
`;

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-kinetic-type", css);
  let o: Options = { ...defaults, ...options };
  const root = host.ownerDocument.createElement("div");
  root.className = "pb-kt";
  root.setAttribute("role", "img");
  host.appendChild(root);
  rt.onDestroy(() => root.remove());

  type Ch = { el: HTMLElement; i: number; line: number };
  let chars: Ch[] = [];
  let lines: HTMLElement[] = [];
  let px = -1; // pointer x in 0..1 over the root, -1 when outside
  let fs = 100;

  function build() {
    root.replaceChildren();
    root.setAttribute("aria-label", o.text.replace(/\|/g, " "));
    root.style.background = o.paper;
    root.style.color = o.color;
    root.style.fontWeight = String(o.weight);
    chars = [];
    lines = [];
    let k = 0;
    (o.text.trim() ? o.text.split("|").map((w) => w.trim()).filter(Boolean).slice(0, 5) : ["TYPE"]).forEach((word, li) => {
      const ln = host.ownerDocument.createElement("span");
      ln.className = "ln";
      ln.setAttribute("aria-hidden", "true");
      for (const c of word) {
        const el = host.ownerDocument.createElement("span");
        el.className = "ch";
        el.textContent = c === " " ? " " : c;
        if (k % 7 === 3) el.style.color = o.accent;
        ln.appendChild(el);
        chars.push({ el, i: k++, line: li });
      }
      root.appendChild(ln);
      lines.push(ln);
    });
    fit();
  }
  function fit() {
    const w = root.clientWidth * 0.92;
    const h = root.clientHeight * 0.92;
    let best = 400;
    root.style.fontSize = "100px";
    for (const ln of lines) best = Math.min(best, (100 * w) / Math.max(1, ln.scrollWidth));
    fs = Math.max(12, Math.min(best, h / Math.max(1, lines.length) / (0.95 + o.amount * (o.mode === "stretch" ? 0.7 : 0.25))));
    root.style.fontSize = fs + "px";
  }
  rt.resize(() => {
    fit();
    rt.invalidate();
  });
  rt.on<PointerEvent>(root, "pointermove", (e) => {
    const r = root.getBoundingClientRect();
    px = (e.clientX - r.left) / r.width;
    rt.invalidate();
  });
  rt.on(root, "pointerleave", () => (px = -1));
  build();

  const frame = (t: number) => {
    const reduced = rt.reduced;
    const free = reduced || t > 1.2 + chars.length * 0.045 + lines.length * 0.15;
    for (const ln of lines) ln.classList.toggle("free", free);
    for (const c of chars) {
      const intro = reduced ? 1 : ease.expo(clamp((t - c.i * 0.045 - c.line * 0.15) / 0.9));
      const ph = t * o.speed * 2.4 + c.i * o.stagger * 1.3;
      let near = 0;
      if (px >= 0 && o.pointer > 0) {
        const r = c.el.getBoundingClientRect();
        const rr = root.getBoundingClientRect();
        const cx = (r.left + r.width / 2 - rr.left) / rr.width;
        near = Math.max(0, 1 - Math.abs(cx - px) / 0.18) * o.pointer;
      }
      let y = 0;
      let sy = 1;
      let sx = 1;
      let rot = 0;
      const wv = reduced ? 0.5 : Math.sin(ph);
      if (o.mode === "wave") y = wv * fs * 0.16 * o.amount;
      else if (o.mode === "stretch") {
        sy = 1 + (wv * 0.5 + 0.5) * 0.9 * o.amount;
        sx = 1 / Math.sqrt(sy);
      } else rot = wv * 14 * o.amount;
      sy += near * 0.7;
      sx /= 1 + near * 0.25;
      c.el.style.transform = `translate3d(0,${((1 - intro) * 1.05 * fs + y).toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg) scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
    }
  };
  rt.raf((t) => frame(t));

  return rt.handle<Options>({
    update(next) {
      const rebuild = next.text !== undefined || next.accent !== undefined;
      o = { ...o, ...next };
      root.style.background = o.paper;
      root.style.color = o.color;
      root.style.fontWeight = String(o.weight);
      if (rebuild) build();
      else fit();
    },
  });
}
