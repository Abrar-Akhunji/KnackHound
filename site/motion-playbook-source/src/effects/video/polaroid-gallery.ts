/**
 * Interactive polaroid gallery (DOM + Pointer Events).
 * Instant photos lie loosely on a table. Drag one to move it, click it to flip it over and read the note on the
 * back, hover to lift it. The pile drops in with a stagger; "replay" throws it again.
 */
import { clamp, createRuntime, defaultsOf, type Handle, type ParamDef } from "../_lib/runtime";
import { photo, rng } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "count", label: "Photos", type: "range", min: 4, max: 12, step: 1, default: 8 },
  { key: "spread", label: "Tilt spread (deg)", type: "range", min: 0, max: 30, step: 1, default: 14 },
  { key: "lift", label: "Hover lift (px)", type: "range", min: 0, max: 30, step: 1, default: 12 },
  { key: "flip", label: "Click to flip", type: "bool", default: true },
  { key: "note", label: "Note on the back", type: "text", default: "Wish you were here" },
  { key: "paper", label: "Photo paper", type: "color", default: "#fbfaf6" },
  { key: "table", label: "Table", type: "color", default: "#b9a88c" },
];
export interface Options {
  count: number;
  spread: number;
  lift: number;
  flip: boolean;
  note: string;
  paper: string;
  table: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `
.pb-pg{position:absolute;inset:0;overflow:hidden;touch-action:none;font-family:"Geist",system-ui,sans-serif;--w:150px}
.pb-pg .pos{position:absolute;left:0;top:0;width:var(--w);height:calc(var(--w)*1.22);margin:calc(var(--w)*-.61) 0 0 calc(var(--w)*-.5);cursor:grab;touch-action:none;will-change:transform;outline:none}
.pb-pg .pos.drag{cursor:grabbing}
.pb-pg .pos:focus-visible .card{outline:2px solid #111;outline-offset:3px}
.pb-pg .in{width:100%;height:100%;animation:pb-pg-drop .8s cubic-bezier(.2,.9,.3,1.15) both;animation-delay:var(--d)}
.pb-pg .card{position:relative;width:100%;height:100%;transform-style:preserve-3d;transition:transform .6s cubic-bezier(.3,.8,.3,1),box-shadow .25s}
.pb-pg .pos:hover .card,.pb-pg .pos.drag .card{transform:translateY(calc(var(--lift)*-1px)) scale(1.04)}
.pb-pg .pos.flipped .card{transform:rotateY(180deg) translateY(calc(var(--lift)*-1px))}
.pb-pg .face{position:absolute;inset:0;backface-visibility:hidden;box-shadow:0 8px 22px rgba(40,25,10,.28),0 1px 2px rgba(0,0,0,.2);padding:7% 7% 0;box-sizing:border-box}
.pb-pg .front canvas{width:100%;aspect-ratio:1;display:block;filter:saturate(.92) contrast(1.02)}
.pb-pg .front b{position:absolute;left:7%;right:7%;bottom:5%;font:400 clamp(12px,calc(var(--w)*.1),20px)/1 "Instrument Serif",Georgia,serif;color:#3a342c;text-align:center}
.pb-pg .back{transform:rotateY(180deg);display:grid;place-items:center;padding:12%;text-align:center;font:400 clamp(13px,calc(var(--w)*.115),22px)/1.15 "Instrument Serif",Georgia,serif;color:#4b4338}
.pb-pg .back i{display:block;font:500 9px/1 "Geist Mono",monospace;letter-spacing:.12em;text-transform:uppercase;margin-top:10px;opacity:.55}
@keyframes pb-pg-drop{from{opacity:0;transform:translateY(-120%) rotate(-25deg) scale(1.2)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.pb-pg .in{animation:none}.pb-pg .card{transition:none}}
`;

const CAP = ["Golden hour", "Day trip", "Low tide", "Market morning", "Last light", "Summer '24", "Roadside", "Window seat", "Slow Sunday", "Harbour", "Hilltop", "Café stop"];

interface P { el: HTMLElement; fx: number; fy: number; rot: number }

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-polaroid-gallery", css);
  let o: Options = { ...defaults, ...options };
  const root = host.ownerDocument.createElement("div");
  root.className = "pb-pg";
  root.setAttribute("role", "group");
  root.setAttribute("aria-label", "Photo gallery. Drag photos to move them, press Enter to flip.");
  host.appendChild(root);
  rt.onDestroy(() => root.remove());
  let items: P[] = [];
  let z = 10;

  const place = (p: P) => {
    const W = root.clientWidth;
    const H = root.clientHeight;
    p.el.style.transform = `translate(${(p.fx * W).toFixed(1)}px,${(p.fy * H).toFixed(1)}px) rotate(${p.rot}deg)`;
  };
  function build() {
    root.replaceChildren();
    root.style.background = `radial-gradient(120% 90% at 50% 40%, ${o.table}, color-mix(in srgb, ${o.table} 78%, #000))`;
    root.style.setProperty("--lift", String(o.lift));
    const size = clamp(Math.min(root.clientWidth * 0.3, root.clientHeight * 0.46), 84, 200);
    root.style.setProperty("--w", `${size}px`);
    const r = rng(7);
    items = Array.from({ length: o.count }, (_, i) => {
      const el = host.ownerDocument.createElement("div");
      el.className = "pos";
      el.tabIndex = 0;
      el.setAttribute("role", "button");
      el.setAttribute("aria-label", `${CAP[i % CAP.length]} photo`);
      const cv = host.ownerDocument.createElement("canvas");
      cv.width = cv.height = 220;
      cv.getContext("2d")!.drawImage(photo(i * 3 + 2, 220, 220), 0, 0);
      el.innerHTML = `<div class="in" style="--d:${(i * 0.09).toFixed(2)}s"><div class="card"><div class="face front" style="background:${o.paper}"><b>${CAP[i % CAP.length]}</b></div><div class="face back" style="background:${o.paper}"><div>${o.note.replace(/</g, "&lt;")}<i>№ ${String(i + 1).padStart(2, "0")}</i></div></div></div></div>`;
      el.querySelector(".front")!.prepend(cv);
      const p: P = { el, fx: 0.5 + (r() - 0.5) * 0.62, fy: 0.5 + (r() - 0.5) * 0.5, rot: Math.round((r() - 0.5) * 2 * o.spread) };
      el.style.zIndex = String(i + 1);
      root.appendChild(el);
      place(p);
      wire(p);
      return p;
    });
  }
  function wire(p: P) {
    let sx = 0;
    let sy = 0;
    let ox = 0;
    let oy = 0;
    let moved = 0;
    const el = p.el;
    el.addEventListener("pointerdown", (e) => {
      el.setPointerCapture(e.pointerId);
      sx = e.clientX;
      sy = e.clientY;
      ox = p.fx;
      oy = p.fy;
      moved = 0;
      el.style.zIndex = String(++z);
      el.classList.add("drag");
    });
    el.addEventListener("pointermove", (e) => {
      if (!el.classList.contains("drag")) return;
      const W = root.clientWidth;
      const H = root.clientHeight;
      moved = Math.max(moved, Math.hypot(e.clientX - sx, e.clientY - sy));
      p.fx = clamp(ox + (e.clientX - sx) / W, 0.05, 0.95);
      p.fy = clamp(oy + (e.clientY - sy) / H, 0.08, 0.92);
      place(p);
    });
    const end = () => {
      if (!el.classList.contains("drag")) return;
      el.classList.remove("drag");
      if (moved < 5 && o.flip) toggle(el);
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", () => el.classList.remove("drag"));
    el.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && o.flip) {
        e.preventDefault();
        toggle(el);
      }
      const step = 0.03;
      const k = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key as "ArrowLeft"];
      if (k) {
        e.preventDefault();
        p.fx = clamp(p.fx + k[0], 0.05, 0.95);
        p.fy = clamp(p.fy + k[1], 0.08, 0.92);
        place(p);
      }
    });
  }
  const toggle = (el: HTMLElement) => el.classList.toggle("flipped");
  build();
  rt.resize(() => {
    root.style.setProperty("--w", `${clamp(Math.min(root.clientWidth * 0.3, root.clientHeight * 0.46), 84, 200)}px`);
    items.forEach(place);
  });

  return rt.handle<Options>({
    update(n) {
      o = { ...o, ...n };
      const full = n.count !== undefined || n.note !== undefined || n.paper !== undefined || n.table !== undefined || n.spread !== undefined;
      if (full) build();
      else root.style.setProperty("--lift", String(o.lift));
    },
    replay: build,
  });
}
