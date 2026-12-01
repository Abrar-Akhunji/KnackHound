/**
 * Floating image cards (DOM, depth parallax).
 * Photo cards of different sizes hover at different depths. Each drifts on its own slow orbit; the pointer
 * moves near cards more than far ones; hovering a card calms it, lifts it and brings it to the front.
 */
import { clamp, createRuntime, defaultsOf, lerp, type Handle, type ParamDef } from "../_lib/runtime";
import { photo, rng } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "count", label: "Cards", type: "range", min: 4, max: 16, step: 1, default: 9 },
  { key: "depth", label: "Pointer parallax", type: "range", min: 0, max: 2, step: 0.05, default: 1 },
  { key: "drift", label: "Drift", type: "range", min: 0, max: 2, step: 0.05, default: 1 },
  { key: "radius", label: "Corner radius", type: "range", min: 0, max: 28, step: 1, default: 14 },
  { key: "headline", label: "Headline", type: "text", default: "Selected work" },
  { key: "ink", label: "Ink", type: "color", default: "#16150f" },
  { key: "background", label: "Background", type: "color", default: "#efece4" },
];
export interface Options {
  count: number;
  depth: number;
  drift: number;
  radius: number;
  headline: string;
  ink: string;
  background: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `
.pb-fc{position:absolute;inset:0;overflow:hidden;font-family:"Geist",system-ui,sans-serif}
.pb-fc h2{position:absolute;inset:0;margin:0;display:grid;place-items:center;font:400 clamp(44px,13vw,180px)/.9 "Instrument Serif",Georgia,serif;letter-spacing:-.03em;text-align:center;pointer-events:none}
.pb-fc .c{position:absolute;left:0;top:0;overflow:hidden;box-shadow:0 18px 40px rgba(0,0,0,.2);will-change:transform;cursor:pointer;background:#ccc;transition:box-shadow .3s}
.pb-fc .c:hover,.pb-fc .c:focus-visible{box-shadow:0 30px 60px rgba(0,0,0,.32);outline:none}
.pb-fc .c canvas{width:100%;height:100%;display:block;object-fit:cover}
.pb-fc .c span{position:absolute;left:8px;bottom:6px;font:500 9px/1 "Geist Mono",monospace;letter-spacing:.1em;text-transform:uppercase;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.6)}
`;
interface C { el: HTMLElement; bx: number; by: number; w: number; z: number; ph: number; calm: number; rot: number }

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-floating-cards", css);
  let o: Options = { ...defaults, ...options };
  const root = host.ownerDocument.createElement("div");
  root.className = "pb-fc";
  const h2 = host.ownerDocument.createElement("h2");
  root.appendChild(h2);
  host.appendChild(root);
  rt.onDestroy(() => root.remove());
  let cards: C[] = [];
  let px = 0;
  let py = 0;
  let tx = 0;
  let ty = 0;
  let hover = -1;
  const LABELS = ["Atlas", "Ember", "Quill", "Tidal", "Moss", "Lumen", "Rivet", "Cedar"];

  function build() {
    cards.forEach((c) => c.el.remove());
    root.style.background = o.background;
    root.style.color = o.ink;
    h2.textContent = o.headline;
    const r = rng(13);
    const n = o.count;
    const cols = Math.ceil(Math.sqrt(n * 1.6));
    const rows = Math.ceil(n / cols);
    cards = Array.from({ length: n }, (_, i) => {
      const el = host.ownerDocument.createElement("div");
      el.className = "c";
      el.tabIndex = 0;
      el.setAttribute("role", "img");
      el.setAttribute("aria-label", `${LABELS[i % LABELS.length]} project`);
      const z = 0.45 + r() * 0.85;
      const w = 0.09 + z * 0.075; // fraction of the stage width: near cards are bigger
      const asp = 0.75 + r() * 0.55;
      const cv = host.ownerDocument.createElement("canvas");
      cv.width = 260;
      cv.height = Math.round(260 * asp);
      cv.getContext("2d")!.drawImage(photo(i * 5 + 60, 260, cv.height), 0, 0);
      el.append(cv);
      el.insertAdjacentHTML("beforeend", `<span>${LABELS[i % LABELS.length]}</span>`);
      el.dataset.asp = String(asp);
      el.addEventListener("pointerenter", () => (hover = i));
      el.addEventListener("pointerleave", () => (hover = -1));
      el.addEventListener("focus", () => (hover = i));
      el.addEventListener("blur", () => (hover = -1));
      root.appendChild(el);
      const gx = i % cols;
      const gy = Math.floor(i / cols);
      const bx = (gx + 0.5) / cols + (r() - 0.5) * 0.1;
      let by = (gy + 0.5) / rows + (r() - 0.5) * 0.12;
      // keep a clear band through the middle so the headline stays readable
      if (Math.abs(by - 0.5) < 0.17 && Math.abs(bx - 0.5) < 0.3) by = by < 0.5 ? 0.2 : 0.8;
      return {
        el,
        bx,
        by,
        w,
        z,
        ph: r() * 6.28,
        calm: 0,
        rot: (r() - 0.5) * 6,
      };
    });
  }
  build();
  rt.on<PointerEvent>(root, "pointermove", (e) => {
    const b = root.getBoundingClientRect();
    tx = ((e.clientX - b.left) / b.width - 0.5) * 2;
    ty = ((e.clientY - b.top) / b.height - 0.5) * 2;
  });
  rt.on(root, "pointerleave", () => (tx = ty = 0));

  rt.raf((t, dt) => {
    const W = root.clientWidth;
    const H = root.clientHeight;
    const k = 1 - Math.exp(-dt * 4);
    px = lerp(px, tx, k);
    py = lerp(py, ty, k);
    cards.forEach((c, i) => {
      c.calm = lerp(c.calm, i === hover ? 1 : 0, 1 - Math.exp(-dt * 8));
      const w = clamp(c.w * W, 64, 260);
      const h = w / Number(c.el.dataset.asp);
      const amp = rt.reduced ? 0 : o.drift * 16 * c.z * (1 - c.calm);
      const x = c.bx * W + Math.sin(t * 0.35 * (0.6 + c.z) + c.ph) * amp - px * o.depth * 44 * c.z;
      const y = c.by * H + Math.cos(t * 0.3 * (0.6 + c.z) + c.ph * 1.3) * amp - py * o.depth * 30 * c.z;
      const sc = 1 + c.calm * 0.14;
      c.el.style.width = `${w.toFixed(1)}px`;
      c.el.style.height = `${h.toFixed(1)}px`;
      c.el.style.borderRadius = `${o.radius}px`;
      c.el.style.zIndex = String(c.calm > 0.05 ? 90 : Math.round(c.z * 50));
      c.el.style.transform = `translate3d(${(x - w / 2).toFixed(1)}px,${(y - h / 2).toFixed(1)}px,0) rotate(${(c.rot * (1 - c.calm)).toFixed(2)}deg) scale(${sc.toFixed(3)})`;
    });
  });

  return rt.handle<Options>({
    update(n) {
      const rebuild = n.count !== undefined;
      o = { ...o, ...n };
      root.style.background = o.background;
      root.style.color = o.ink;
      h2.textContent = o.headline;
      if (rebuild) build();
    },
    replay() {
      px = py = tx = ty = 0;
      rt.resetClock();
    },
  });
}
