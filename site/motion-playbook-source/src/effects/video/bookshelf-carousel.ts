/**
 * 3D bookshelf carousel (CSS 3D).
 * Books stand spine-out on a shelf. The active book slides forward and turns to show its cover, its neighbours
 * make room. Hover or focus previews a book; click, arrow keys or autoplay change the active one.
 */
import { clamp, createRuntime, defaultsOf, lerp, type Handle, type ParamDef } from "../_lib/runtime";
import { rng } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "count", label: "Books", type: "range", min: 6, max: 18, step: 1, default: 12 },
  { key: "pull", label: "Pull-out (px)", type: "range", min: 20, max: 160, step: 5, default: 90 },
  { key: "turn", label: "Cover turn (deg)", type: "range", min: 0, max: 90, step: 1, default: 62 },
  { key: "autoplay", label: "Autoplay", type: "bool", default: true },
  { key: "interval", label: "Seconds per book", type: "range", min: 1.5, max: 6, step: 0.5, default: 2.8 },
  { key: "wood", label: "Shelf colour", type: "color", default: "#b98b5c" },
  { key: "background", label: "Wall colour", type: "color", default: "#efe9dc" },
];
export interface Options {
  count: number;
  pull: number;
  turn: number;
  autoplay: boolean;
  interval: number;
  wood: string;
  background: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `
.pb-bs{position:absolute;inset:0;perspective:1400px;overflow:hidden;display:grid;align-items:end;outline:none;font-family:"Geist",system-ui,sans-serif}
.pb-bs .shelf{position:absolute;left:4%;right:4%;bottom:18%;height:16px;border-radius:2px;box-shadow:0 18px 30px rgba(0,0,0,.2)}
.pb-bs .row{position:absolute;left:0;right:0;bottom:calc(18% + 16px);height:56%;transform-style:preserve-3d}
.pb-bs .book{position:absolute;bottom:0;transform-style:preserve-3d;cursor:pointer;will-change:transform}
.pb-bs .f{position:absolute;backface-visibility:hidden;overflow:hidden;display:grid;align-content:space-between;padding:8px 6px;box-sizing:border-box}
.pb-bs .spine{left:0;top:0;width:100%;height:100%;writing-mode:vertical-rl;color:rgba(255,255,255,.92);font:600 var(--fs,12px)/1 "Geist",sans-serif;letter-spacing:.06em;text-transform:uppercase;padding:12px 0;justify-content:center;transform:translateZ(var(--d))}
.pb-bs .cover{left:0;top:0;width:var(--d2);height:100%;transform-origin:0 50%;transform:rotateY(-90deg)}
.pb-bs .cover b{font:400 clamp(14px,2.4vw,24px)/1 "Instrument Serif",Georgia,serif;color:#fff}
.pb-bs .cover i{font:500 9px/1 "Geist Mono",monospace;color:rgba(255,255,255,.8);letter-spacing:.1em;text-transform:uppercase}
.pb-bs .back{left:0;top:0;width:100%;height:100%;transform:translateZ(calc(var(--d)*-1)) rotateY(180deg);background:#222}
`;

const TITLES = ["Ground Rules", "The Quiet Grid", "Salt & Light", "Notes on Type", "Slow Systems", "Paper Weather", "Small Machines", "After Hours", "Field Guide", "Common Ground", "Soft Edges", "Open Source", "Night Shift", "Better Maps", "First Draft", "Still Life", "Long Form", "Signal Flow"];

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-bookshelf-carousel", css);
  let o: Options = { ...defaults, ...options };
  const root = host.ownerDocument.createElement("div");
  root.className = "pb-bs";
  root.tabIndex = 0;
  root.setAttribute("role", "listbox");
  root.setAttribute("aria-label", "Bookshelf");
  const row = host.ownerDocument.createElement("div");
  row.className = "row";
  const shelf = host.ownerDocument.createElement("div");
  shelf.className = "shelf";
  root.append(row, shelf);
  host.appendChild(root);
  rt.onDestroy(() => root.remove());
  let books: { el: HTMLElement; w: number; h: number; k: number }[] = [];
  let active = 0;
  let wait = 0;
  let lastUser = -99;

  function build() {
    row.replaceChildren();
    root.style.background = `linear-gradient(180deg, ${o.background}, color-mix(in srgb, ${o.background} 85%, #000))`;
    shelf.style.background = o.wood;
    const r = rng(11);
    books = Array.from({ length: o.count }, (_, i) => {
      const sc = clamp(Math.min(root.clientHeight / 300, root.clientWidth / (o.count * 48)), 0.5, 1.8); // books scale with the stage and always fit its width
      const w = (28 + r() * 18) * sc;
      const h = (150 + r() * 60) * sc;
      const d = 90;
      const hue = Math.round(r() * 360);
      const el = host.ownerDocument.createElement("div");
      el.className = "book";
      el.setAttribute("role", "option");
      el.setAttribute("aria-label", TITLES[i % TITLES.length]);
      el.style.cssText = `width:${w}px;height:${h}px;--d:${d / 2}px;--d2:${d}px;--fs:${Math.max(6, Math.min(12, w * 0.4)).toFixed(1)}px`;
      const col = `hsl(${hue} 38% 38%)`;
      el.innerHTML = `<div class="f spine" style="background:${col}">${TITLES[i % TITLES.length]}</div><div class="f cover" style="background:linear-gradient(135deg,hsl(${hue} 45% 45%),hsl(${(hue + 40) % 360} 40% 30%))"><i>Vol. ${i + 1}</i><b>${TITLES[i % TITLES.length]}</b></div><div class="f back"></div>`;
      el.onclick = () => select(i, true);
      row.appendChild(el);
      return { el, w, h, k: 0 };
    });
    layout();
  }
  let xs: number[] = [];
  function layout() {
    const total = books.reduce((s, b) => s + b.w + 3, 0);
    const start = (root.clientWidth - total) / 2;
    let x = start;
    xs = books.map((b) => {
      const v = x;
      x += b.w + 3;
      return v;
    });
  }
  const select = (i: number, user = false) => {
    active = ((i % o.count) + o.count) % o.count;
    if (user) lastUser = rt.time();
    rt.invalidate();
  };
  build();
  rt.resize(() => {
    build(); // book sizes depend on the stage size
    rt.invalidate();
  });
  rt.on<KeyboardEvent>(root, "keydown", (e) => {
    if (e.key === "ArrowRight") select(active + 1, true);
    if (e.key === "ArrowLeft") select(active - 1, true);
  });

  rt.raf((t, dt) => {
    wait += dt;
    if (o.autoplay && !rt.reduced && t - lastUser > 3 && wait > o.interval) {
      select(active + 1);
      wait = 0;
    }
    const k = 1 - Math.exp(-dt * 6);
    books.forEach((b, i) => {
      const on = i === active ? 1 : 0;
      b.k = lerp(b.k, on, k);
      const dist = i - active;
      const push = dist === 0 ? 0 : (dist > 0 ? 1 : -1) * clamp(1 - Math.abs(dist) / 4) * 46 * (0.4 + b.k * 0);
      const x = xs[i] + push + b.k * 0;
      const tz = b.k * o.pull;
      const ry = b.k * -o.turn;
      const lift = b.k * 6;
      b.el.style.transform = `translate3d(${x.toFixed(1)}px,${-lift}px,${tz.toFixed(1)}px) rotateY(${ry.toFixed(1)}deg)`;
      b.el.style.zIndex = String(i === active ? 100 : 50 - Math.abs(dist));
      b.el.setAttribute("aria-selected", String(i === active));
    });
  });

  return rt.handle<Options>({
    update(n) {
      const rebuild = n.count !== undefined || n.wood !== undefined || n.background !== undefined;
      o = { ...o, ...n };
      if (rebuild) build();
    },
    replay() {
      active = 0;
      wait = 0;
    },
  });
}
