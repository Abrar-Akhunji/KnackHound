/**
 * Animated cutout collage & interactive sticker canvas (SVG + DOM).
 * Die-cut stickers with a white border. "collage" arranges them around a title and keeps them gently alive;
 * "stickers" is an open canvas: drag, wheel to scale, double-click to rotate, click empty space to add more.
 */
import { clamp, createRuntime, defaultsOf, ease, type Handle, type ParamDef } from "../_lib/runtime";
import { rng } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "mode", label: "Mode", type: "select", options: ["collage", "stickers"], default: "collage" },
  { key: "count", label: "Stickers", type: "range", min: 4, max: 24, step: 1, default: 12 },
  { key: "size", label: "Size", type: "range", min: 50, max: 150, step: 5, default: 96 },
  { key: "wobble", label: "Wobble", type: "range", min: 0, max: 1, step: 0.05, default: 0.5 },
  { key: "outline", label: "Die-cut border", type: "range", min: 0, max: 8, step: 0.5, default: 4.5 },
  { key: "palette", label: "Palette", type: "select", options: ["bright", "pastel", "mono"], default: "bright" },
  { key: "title", label: "Title (collage)", type: "text", default: "hello" },
  { key: "paper", label: "Paper", type: "color", default: "#f3efe4" },
];
export interface Options {
  mode: "collage" | "stickers";
  count: number;
  size: number;
  wobble: number;
  outline: number;
  palette: "bright" | "pastel" | "mono";
  title: string;
  paper: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `
.pb-sk{position:absolute;inset:0;overflow:hidden;touch-action:none;font-family:"Geist",system-ui,sans-serif;user-select:none;-webkit-user-select:none}
.pb-sk .ttl{position:absolute;inset:0;display:grid;place-items:center;font:400 clamp(64px,22vw,260px)/.9 "Instrument Serif",Georgia,serif;color:#16150f;letter-spacing:-.03em;pointer-events:none}
.pb-sk .st{position:absolute;left:0;top:0;cursor:grab;will-change:transform;touch-action:none;outline:none}
.pb-sk .st.drag{cursor:grabbing}
.pb-sk .st svg{display:block;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 3px 4px rgba(0,0,0,.22))}
.pb-sk .st:focus-visible svg{filter:drop-shadow(0 0 0 #000) drop-shadow(0 0 3px #1a6cff)}
.pb-sk .hint{position:absolute;left:12px;bottom:10px;font:500 10px/1 "Geist Mono",monospace;letter-spacing:.08em;text-transform:uppercase;color:rgba(0,0,0,.45);pointer-events:none}
`;

const PALETTES = {
  bright: ["#ff4d3d", "#ffc400", "#1f7aff", "#19b36b", "#ff7ac6", "#7a4dff"],
  pastel: ["#f7a8a0", "#f9d98a", "#a5c8f7", "#a9dfc0", "#f4b6dc", "#c5b3f7"],
  mono: ["#111111", "#3a3a3a", "#6a6a6a", "#9a9a9a", "#c8c8c8", "#1f1f1f"],
} as const;
type Shape = { body: string; detail?: string };
const SHAPES: ((c: string) => Shape)[] = [
  () => ({ body: '<path d="M50 6l13 28 30 3-22 21 6 30-27-15-27 15 6-30L7 37l30-3z"/>' }),
  () => ({ body: '<path d="M50 90C8 60 4 30 28 20c12-5 22 4 22 12 0-8 10-17 22-12 24 10 20 40-22 70z"/>' }),
  () => ({ body: '<circle cx="50" cy="50" r="42"/>', detail: '<circle cx="35" cy="42" r="5" fill="#16150f"/><circle cx="65" cy="42" r="5" fill="#16150f"/><path d="M28 60q22 22 44 0" fill="none" stroke="#16150f" stroke-width="5" stroke-linecap="round"/>' }),
  () => ({ body: [0, 60, 120, 180, 240, 300].map((a) => `<circle cx="${50 + 28 * Math.cos((a * Math.PI) / 180)}" cy="${50 + 28 * Math.sin((a * Math.PI) / 180)}" r="17"/>`).join("") + '<circle cx="50" cy="50" r="16"/>', detail: '<circle cx="50" cy="50" r="12" fill="#ffe27a"/>' }),
  () => ({ body: '<path d="M58 4 22 54h24l-8 42 40-56H54z"/>' }),
  () => ({ body: '<circle cx="50" cy="50" r="26"/>' + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path transform="rotate(${a} 50 50)" d="M50 4l7 14H43z"/>`).join("") }),
  () => ({ body: '<circle cx="32" cy="58" r="22"/><circle cx="56" cy="44" r="26"/><circle cx="76" cy="62" r="18"/><rect x="20" y="58" width="68" height="22" rx="10"/>' }),
  () => ({ body: '<path d="M8 38h50V14l34 36-34 36V62H8z"/>' }),
  () => ({ body: '<path d="M50 4C54 36 64 46 96 50 64 54 54 64 50 96 46 64 36 54 4 50 36 46 46 36 50 4z"/>' }),
  () => ({ body: '<rect x="6" y="26" width="88" height="48" rx="24"/>', detail: '<text x="50" y="58" text-anchor="middle" font-family="Geist,Arial Black,sans-serif" font-weight="800" font-size="24" fill="#fff">WOW</text>' }),
  () => ({ body: '<path d="M50 94C14 70 6 44 22 26c12-12 24-4 28 6 4-10 16-18 28-6 16 18 8 44-28 68z" transform="rotate(180 50 50)"/>' }),
  () => ({ body: '<path d="M10 50a40 40 0 0 1 80 0z"/><rect x="10" y="50" width="80" height="14" rx="7"/>', detail: '<path d="M26 50a24 24 0 0 1 48 0" fill="none" stroke="#fff" stroke-width="5" opacity=".6"/>' }),
];

interface S { el: HTMLElement; x: number; y: number; rot: number; sc: number; ph: number; born: number; hx: number; hy: number }

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-sticker-collage", css);
  let o: Options = { ...defaults, ...options };
  const root = host.ownerDocument.createElement("div");
  root.className = "pb-sk";
  host.appendChild(root);
  rt.onDestroy(() => root.remove());
  const title = host.ownerDocument.createElement("div");
  title.className = "ttl";
  title.setAttribute("aria-hidden", "false");
  root.appendChild(title);
  const hint = host.ownerDocument.createElement("div");
  hint.className = "hint";
  root.appendChild(hint);
  let list: S[] = [];
  let seq = 0;
  let z = 10;
  let t0 = 0;
  const r = rng(31);

  const svg = (i: number, col: string) => {
    const s = SHAPES[i % SHAPES.length](col);
    const w = o.outline * 2;
    return `<svg viewBox="-10 -10 120 120" aria-hidden="true"><g style="fill:#fff;stroke:#fff;stroke-width:${w};stroke-linejoin:round">${s.body}</g><g style="fill:${col}">${s.body}</g>${s.detail ?? ""}</svg>`;
  };
  function add(x: number, y: number, born: number, i = seq++) {
    const el = host.ownerDocument.createElement("div");
    el.className = "st";
    el.tabIndex = 0;
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", "Sticker");
    const pal = PALETTES[o.palette];
    el.innerHTML = svg(i, pal[i % pal.length]);
    el.style.zIndex = String(++z);
    root.appendChild(el);
    const s: S = { el, x, y, rot: (r() - 0.5) * 50, sc: 0.8 + r() * 0.5, ph: r() * 6.28, born, hx: 0, hy: 0 };
    drag(s);
    list.push(s);
    return s;
  }
  function drag(s: S) {
    let sx = 0;
    let sy = 0;
    let ox = 0;
    let oy = 0;
    s.el.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      s.el.setPointerCapture(e.pointerId);
      s.el.classList.add("drag");
      sx = e.clientX;
      sy = e.clientY;
      ox = s.x;
      oy = s.y;
      s.el.style.zIndex = String(++z);
    });
    s.el.addEventListener("pointermove", (e) => {
      if (!s.el.classList.contains("drag")) return;
      s.x = clamp(ox + (e.clientX - sx) / root.clientWidth, 0.02, 0.98);
      s.y = clamp(oy + (e.clientY - sy) / root.clientHeight, 0.04, 0.96);
      rt.invalidate();
    });
    const up = () => s.el.classList.remove("drag");
    s.el.addEventListener("pointerup", up);
    s.el.addEventListener("pointercancel", up);
    s.el.addEventListener("dblclick", () => {
      s.rot += 20;
      rt.invalidate();
    });
    s.el.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        s.sc = clamp(s.sc * (e.deltaY < 0 ? 1.06 : 0.94), 0.4, 2.4);
        rt.invalidate();
      },
      { passive: false },
    );
    s.el.addEventListener("keydown", (e) => {
      if (e.key === "r" || e.key === "R") s.rot += 20;
      else if (e.key === "+" || e.key === "=") s.sc = clamp(s.sc * 1.1, 0.4, 2.4);
      else if (e.key === "-") s.sc = clamp(s.sc * 0.9, 0.4, 2.4);
      else if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        s.x = clamp(s.x + (e.key === "ArrowRight" ? 0.02 : e.key === "ArrowLeft" ? -0.02 : 0), 0.02, 0.98);
        s.y = clamp(s.y + (e.key === "ArrowDown" ? 0.03 : e.key === "ArrowUp" ? -0.03 : 0), 0.04, 0.96);
      }
      rt.invalidate();
    });
  }
  function build() {
    list.forEach((s) => s.el.remove());
    list = [];
    seq = 0;
    root.style.background = o.paper;
    title.textContent = o.mode === "collage" ? o.title : "";
    hint.textContent = o.mode === "stickers" ? "Drag · wheel to scale · double-click to rotate · click to add" : "";
    t0 = rt.time();
    for (let i = 0; i < o.count; i++) {
      let x: number;
      let y: number;
      if (o.mode === "collage") {
        // a loose ring around the title, alternating radii
        const a = (i / o.count) * Math.PI * 2 + 0.3;
        const rad = i % 2 ? 0.36 : 0.44;
        x = 0.5 + Math.cos(a) * rad * 1.15 + (r() - 0.5) * 0.06;
        y = 0.5 + Math.sin(a) * rad * 0.82 + (r() - 0.5) * 0.06;
      } else {
        x = 0.1 + r() * 0.8;
        y = 0.12 + r() * 0.76;
      }
      add(clamp(x, 0.06, 0.94), clamp(y, 0.08, 0.92), t0 + i * 0.07);
    }
  }
  build();
  rt.on<PointerEvent>(root, "pointerdown", (e) => {
    if (o.mode !== "stickers" || list.length >= 40) return;
    const b = root.getBoundingClientRect();
    add((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height, rt.time());
  });

  rt.raf((t) => {
    const W = root.clientWidth;
    const H = root.clientHeight;
    const base = clamp(Math.min(W, H) * 0.0021 * o.size, 34, 220);
    for (const s of list) {
      const k = rt.reduced ? 1 : clamp((t - s.born) / 0.7);
      const pop = k >= 1 ? 1 : ease.back(k);
      const wob = rt.reduced || s.el.classList.contains("drag") ? 0 : Math.sin(t * 1.3 + s.ph) * o.wobble * 6;
      const bob = rt.reduced ? 0 : Math.sin(t * 0.9 + s.ph * 1.7) * o.wobble * 5;
      const px = s.x * W;
      const py = s.y * H + bob;
      const size = base * s.sc;
      s.el.style.width = s.el.style.height = `${size.toFixed(1)}px`;
      s.el.style.transform = `translate(${(px - size / 2).toFixed(1)}px,${(py - size / 2).toFixed(1)}px) rotate(${(s.rot + wob).toFixed(1)}deg) scale(${(0.0001 + pop).toFixed(3)})`;
      s.el.style.opacity = String(clamp(k * 3));
    }
  });

  return rt.handle<Options>({
    update(n) {
      const rebuild = n.mode !== undefined || n.count !== undefined || n.palette !== undefined || n.outline !== undefined || n.title !== undefined;
      o = { ...o, ...n };
      root.style.background = o.paper;
      if (rebuild) build();
    },
    replay: build,
  });
}
