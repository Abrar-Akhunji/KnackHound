/**
 * Expanding editorial grid (CSS Grid + weighted tracks).
 * A grid of picture tiles. Hover (or click, or focus) one and its column and row grow while the rest give up
 * space; its caption fades in. Idle, the highlight tours the grid by itself.
 */
import { createRuntime, defaultsOf, lerp, type Handle, type ParamDef } from "../_lib/runtime";
import { photo } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "cols", label: "Columns", type: "range", min: 2, max: 5, step: 1, default: 4 },
  { key: "rows", label: "Rows", type: "range", min: 1, max: 3, step: 1, default: 2 },
  { key: "grow", label: "Expansion", type: "range", min: 1.2, max: 5, step: 0.1, default: 2.6 },
  { key: "trigger", label: "Trigger", type: "select", options: ["hover", "click"], default: "hover" },
  { key: "gap", label: "Gap (px)", type: "range", min: 0, max: 24, step: 1, default: 8 },
  { key: "autoplay", label: "Idle tour", type: "bool", default: true },
  { key: "background", label: "Background", type: "color", default: "#14130f" },
];
export interface Options {
  cols: number;
  rows: number;
  grow: number;
  trigger: "hover" | "click";
  gap: number;
  autoplay: boolean;
  background: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `
.pb-eg{position:absolute;inset:0;display:grid;padding:var(--gap);box-sizing:border-box;gap:var(--gap);font-family:"Geist",system-ui,sans-serif}
.pb-eg .cell{position:relative;overflow:hidden;border:0;padding:0;margin:0;border-radius:6px;background:#222;cursor:pointer;min-width:0;min-height:0;text-align:left;color:#fff}
.pb-eg .cell canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(var(--z,1.06));transition:filter .4s}
.pb-eg .cell.dim canvas{filter:brightness(.62) saturate(.8)}
.pb-eg .cell .cap{position:absolute;left:0;right:0;bottom:0;padding:26px 14px 12px;background:linear-gradient(transparent,rgba(0,0,0,.65));opacity:var(--o,0);transform:translateY(calc((1 - var(--o,0))*10px))}
.pb-eg .cell .cap b{display:block;font:400 clamp(16px,2.4vw,26px)/1.05 "Instrument Serif",Georgia,serif}
.pb-eg .cell .cap span{font:500 10px/1.4 "Geist Mono",monospace;letter-spacing:.1em;text-transform:uppercase;opacity:.75}
.pb-eg .cell .no{position:absolute;left:10px;top:8px;font:500 10px/1 "Geist Mono",monospace;letter-spacing:.1em;color:rgba(255,255,255,.85)}
.pb-eg .cell:focus-visible{outline:2px solid #fff;outline-offset:-3px}
`;
const TITLES = ["Open Studio", "Salt Flats", "Night Market", "Quiet Rooms", "Paper Sun", "Long Table", "Field Study", "Soft Machine", "Kiln Light", "Harbour Stills", "Dry Garden", "Tin Roof", "Late Bloom", "Foldout", "Backlit"];

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-expanding-grid", css);
  let o: Options = { ...defaults, ...options };
  const root = host.ownerDocument.createElement("div");
  root.className = "pb-eg";
  root.setAttribute("role", "list");
  host.appendChild(root);
  rt.onDestroy(() => root.remove());
  let cells: { el: HTMLElement; k: number }[] = [];
  let active = -1;
  let colW: number[] = [];
  let rowW: number[] = [];
  let lastUser = -99;
  let wait = 0;
  let tour = 0;

  function build() {
    root.replaceChildren();
    root.style.setProperty("--gap", `${o.gap}px`);
    root.style.background = o.background;
    colW = Array(o.cols).fill(1);
    rowW = Array(o.rows).fill(1);
    active = -1;
    cells = Array.from({ length: o.cols * o.rows }, (_, i) => {
      const el = host.ownerDocument.createElement("button");
      el.type = "button";
      el.className = "cell";
      el.setAttribute("role", "listitem");
      el.setAttribute("aria-label", TITLES[i % TITLES.length]);
      const cv = host.ownerDocument.createElement("canvas");
      cv.width = 480;
      cv.height = 360;
      cv.getContext("2d")!.drawImage(photo(i + 41, 480, 360), 0, 0);
      el.append(cv);
      el.insertAdjacentHTML("beforeend", `<span class="no">${String(i + 1).padStart(2, "0")}</span><div class="cap"><b>${TITLES[i % TITLES.length]}</b><span>Series ${String.fromCharCode(65 + (i % 5))} · ${2019 + (i % 6)}</span></div>`);
      const set = (user: boolean) => {
        active = i;
        if (user) lastUser = rt.time();
        rt.invalidate();
      };
      if (o.trigger === "hover") {
        el.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && set(true));
        el.addEventListener("click", () => set(true)); // touch and keyboard fall back to tap/enter
      } else el.addEventListener("click", () => (active === i ? ((active = -1), (lastUser = rt.time())) : set(true)));
      el.addEventListener("focus", () => set(true));
      root.appendChild(el);
      return { el, k: 0 };
    });
    rt.invalidate();
  }
  build();
  rt.on(root, "pointerleave", () => {
    if (o.trigger === "hover") active = -1;
  });

  rt.raf((t, dt) => {
    wait += dt;
    if (o.autoplay && !rt.reduced && t - lastUser > 3 && wait > 2.2) {
      wait = 0;
      tour = (tour + 1) % cells.length;
      active = tour;
    }
    const k = rt.reduced ? 1 : 1 - Math.exp(-dt * 7);
    const ac = active >= 0 ? active % o.cols : -1;
    const ar = active >= 0 ? Math.floor(active / o.cols) : -1;
    colW = colW.map((v, i) => lerp(v, i === ac ? o.grow : 1, k));
    rowW = rowW.map((v, i) => lerp(v, i === ar ? Math.min(o.grow, 2.2) : 1, k));
    root.style.gridTemplateColumns = colW.map((v) => `${v.toFixed(3)}fr`).join(" ");
    root.style.gridTemplateRows = rowW.map((v) => `${v.toFixed(3)}fr`).join(" ");
    cells.forEach((c, i) => {
      c.k = lerp(c.k, i === active ? 1 : 0, k);
      c.el.style.setProperty("--o", c.k.toFixed(3));
      c.el.style.setProperty("--z", (1.06 - c.k * 0.06).toFixed(3));
      c.el.classList.toggle("dim", active >= 0 && i !== active);
    });
  });

  return rt.handle<Options>({
    update(n) {
      const rebuild = n.cols !== undefined || n.rows !== undefined || n.trigger !== undefined;
      o = { ...o, ...n };
      root.style.setProperty("--gap", `${o.gap}px`);
      root.style.background = o.background;
      if (rebuild) build();
    },
    replay() {
      active = -1;
      tour = 0;
      wait = 0;
    },
  });
}
