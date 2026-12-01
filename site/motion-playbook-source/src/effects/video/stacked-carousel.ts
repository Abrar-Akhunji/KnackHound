/**
 * Stacked project carousel (CSS transforms).
 * Project cards are piled like a deck, each one offset, scaled and dimmed by depth. Click, swipe, press an
 * arrow key or wait: the top card flies off to the side and lands at the back of the deck.
 */
import { createRuntime, defaultsOf, ease, type Handle, type ParamDef } from "../_lib/runtime";
import { photo } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "count", label: "Cards", type: "range", min: 3, max: 9, step: 1, default: 6 },
  { key: "visible", label: "Visible depth", type: "range", min: 2, max: 6, step: 1, default: 4 },
  { key: "offset", label: "Offset (px)", type: "range", min: 6, max: 40, step: 1, default: 20 },
  { key: "tilt", label: "Fan angle (deg)", type: "range", min: 0, max: 10, step: 0.5, default: 3 },
  { key: "autoplay", label: "Autoplay", type: "bool", default: true },
  { key: "interval", label: "Seconds per card", type: "range", min: 1.5, max: 7, step: 0.5, default: 3 },
  { key: "background", label: "Background", type: "color", default: "#ecebe4" },
];
export interface Options {
  count: number;
  visible: number;
  offset: number;
  tilt: number;
  autoplay: boolean;
  interval: number;
  background: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `
.pb-sc{position:absolute;inset:0;display:grid;place-items:center;overflow:hidden;touch-action:pan-y;font-family:"Geist",system-ui,sans-serif;outline:none}
.pb-sc .deck{position:relative;width:min(62%,420px);aspect-ratio:4/3}
.pb-sc .c{position:absolute;inset:0;border-radius:10px;overflow:hidden;background:#fff;box-shadow:0 14px 40px rgba(0,0,0,.22);will-change:transform,opacity;cursor:pointer}
.pb-sc .c canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.pb-sc .c .t{position:absolute;left:0;right:0;bottom:0;padding:34px 16px 14px;background:linear-gradient(transparent,rgba(0,0,0,.6));color:#fff}
.pb-sc .c .t b{display:block;font:400 22px/1.1 "Instrument Serif",Georgia,serif}
.pb-sc .c .t span{font:500 10px/1 "Geist Mono",monospace;letter-spacing:.12em;text-transform:uppercase;opacity:.8}
.pb-sc .dots{position:absolute;bottom:12px;display:flex;gap:6px}
.pb-sc .dots i{width:6px;height:6px;border-radius:50%;background:rgba(0,0,0,.25)}
.pb-sc .dots i.on{background:#111}
`;

const NAMES = ["Atlas", "Northline", "Paper Lantern", "Fieldwork", "Low Tide", "Parallel", "Common Room", "Signal", "Open Hours"];

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-stacked-carousel", css);
  let o: Options = { ...defaults, ...options };
  const root = host.ownerDocument.createElement("div");
  root.className = "pb-sc";
  root.tabIndex = 0;
  root.setAttribute("role", "region");
  root.setAttribute("aria-roledescription", "carousel");
  root.setAttribute("aria-label", "Stacked project cards");
  const deck = host.ownerDocument.createElement("div");
  deck.className = "deck";
  const dots = host.ownerDocument.createElement("div");
  dots.className = "dots";
  root.append(deck, dots);
  host.appendChild(root);
  rt.onDestroy(() => root.remove());
  let cards: HTMLElement[] = [];
  let order: number[] = [];
  let fly = -1; // card index currently flying away
  let flyT = 0;
  let wait = 0;
  let dirn = 1;

  function build() {
    deck.replaceChildren();
    dots.replaceChildren();
    root.style.background = o.background;
    order = Array.from({ length: o.count }, (_, i) => i);
    cards = order.map((i) => {
      const c = host.ownerDocument.createElement("div");
      c.className = "c";
      c.setAttribute("role", "group");
      c.setAttribute("aria-label", `${NAMES[i % NAMES.length]}, ${i + 1} of ${o.count}`);
      const cv = host.ownerDocument.createElement("canvas");
      cv.width = 420;
      cv.height = 315;
      cv.getContext("2d")!.drawImage(photo(i + 20, 420, 315), 0, 0);
      c.appendChild(cv);
      c.insertAdjacentHTML("beforeend", `<div class="t"><span>Project ${String(i + 1).padStart(2, "0")}</span><b>${NAMES[i % NAMES.length]}</b></div>`);
      c.onclick = () => advance(1);
      deck.appendChild(c);
      dots.appendChild(host.ownerDocument.createElement("i"));
      return c;
    });
  }
  function advance(d: number) {
    if (fly >= 0) return;
    dirn = d;
    fly = d > 0 ? order[0] : order[order.length - 1];
    flyT = 0;
    wait = 0;
    rt.invalidate();
  }
  build();
  let sx = 0;
  rt.on<PointerEvent>(root, "pointerdown", (e) => (sx = e.clientX));
  rt.on<PointerEvent>(root, "pointerup", (e) => Math.abs(e.clientX - sx) > 40 && advance(e.clientX < sx ? 1 : -1));
  rt.on<KeyboardEvent>(root, "keydown", (e) => {
    if (e.key === "ArrowRight") advance(1);
    if (e.key === "ArrowLeft") advance(-1);
  });

  rt.raf((_t, dt) => {
    wait += dt;
    if (o.autoplay && !rt.reduced && fly < 0 && wait > o.interval) advance(1);
    if (fly >= 0) {
      flyT += dt / 0.7;
      if (flyT >= 1) {
        if (dirn > 0) order.push(order.shift()!);
        else order.unshift(order.pop()!);
        fly = -1;
        flyT = 0;
      }
    }
    const e = ease.inOut(Math.min(1, flyT));
    order.forEach((ci, depth) => {
      const c = cards[ci];
      let d = depth;
      let x = 0;
      let rot = 0;
      let op = 1;
      if (fly === ci) {
        // fly out sideways in the first half, then slot in at the back in the second half
        const out = Math.min(1, e * 2);
        const back = Math.max(0, e * 2 - 1);
        x = dirn * (out * 70 - back * 70) * 1.0;
        rot = dirn * out * 12 * (1 - back);
        d = dirn > 0 ? depth + back * (o.count - 1) : depth;
        if (dirn < 0) d = (o.count - 1) * (1 - back);
        op = 1 - back * 0.1;
      } else if (fly >= 0) d = dirn > 0 ? depth - e : depth + e;
      const vis = Math.min(d, o.visible);
      const alt = ci % 2 ? 1 : -1;
      c.style.transform = `translate3d(${(x + alt * vis * 2).toFixed(1)}%,${(-vis * o.offset * 0.5).toFixed(1)}px,0) scale(${(1 - vis * 0.055).toFixed(3)}) rotate(${(rot + alt * o.tilt * Math.min(1, vis)).toFixed(2)}deg)`;
      c.style.zIndex = String(100 - Math.round(d * 10) + (fly === ci && e < 0.5 ? 50 : 0));
      c.style.opacity = String(d > o.visible ? 0 : op * (1 - Math.max(0, d - 1) * 0.13));
    });
    const top = order[0];
    [...dots.children].forEach((d, i) => d.classList.toggle("on", i === top));
  });

  return rt.handle<Options>({
    update(n) {
      const rebuild = n.count !== undefined;
      o = { ...o, ...n };
      root.style.background = o.background;
      if (rebuild) build();
    },
    replay() {
      order = order.slice().sort((a, b) => a - b);
      fly = -1;
      wait = 0;
    },
  });
}
