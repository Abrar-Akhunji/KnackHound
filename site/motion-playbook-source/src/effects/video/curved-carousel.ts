/**
 * Curved image carousel (CSS 3D).
 * Cards sit on an arc that bends away from the viewer: the centre card is flat and large, neighbours turn
 * toward the centre and recede. Drag, swipe, wheel, arrow keys or the buttons move it; it autoplays when idle.
 */
import { clamp, createRuntime, defaultsOf, lerp, type Handle, type ParamDef } from "../_lib/runtime";
import { photo } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "count", label: "Cards", type: "range", min: 5, max: 14, step: 1, default: 9 },
  { key: "curve", label: "Curve (deg per card)", type: "range", min: 0, max: 50, step: 1, default: 24 },
  { key: "spacing", label: "Spacing (% of card)", type: "range", min: 50, max: 130, step: 1, default: 78 },
  { key: "autoplay", label: "Autoplay", type: "bool", default: true },
  { key: "interval", label: "Seconds per card", type: "range", min: 1, max: 6, step: 0.5, default: 2.5 },
  { key: "background", label: "Background", type: "color", default: "#f1ede2" },
];
export interface Options {
  count: number;
  curve: number;
  spacing: number;
  autoplay: boolean;
  interval: number;
  background: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `
.pb-cc{position:absolute;inset:0;perspective:1100px;overflow:hidden;touch-action:pan-y;font-family:"Geist",system-ui,sans-serif;outline:none}
.pb-cc .card{position:absolute;left:50%;top:50%;width:min(34%,300px);aspect-ratio:3/4;margin:calc(min(34%,300px)*-.67) 0 0 calc(min(34%,300px)*-.5);border-radius:6px;overflow:hidden;box-shadow:0 16px 40px rgba(0,0,0,.28);will-change:transform;cursor:pointer;background:#222}
.pb-cc .card canvas{display:block;width:100%;height:100%;object-fit:cover}
.pb-cc .card b{position:absolute;left:12px;bottom:10px;color:#fff;font:500 11px/1 "Geist Mono",monospace;letter-spacing:.1em;text-shadow:0 1px 8px rgba(0,0,0,.5)}
.pb-cc .nav{position:absolute;bottom:12px;left:50%;transform:translateX(-50%);display:flex;gap:8px;z-index:50}
.pb-cc .nav button{width:34px;height:34px;border-radius:50%;border:1px solid rgba(0,0,0,.25);background:rgba(255,255,255,.7);cursor:pointer;color:#111;display:grid;place-items:center;padding:0}
.pb-cc .nav svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
`;

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-curved-carousel", css);
  let o: Options = { ...defaults, ...options };
  const root = host.ownerDocument.createElement("div");
  root.className = "pb-cc";
  root.tabIndex = 0;
  root.setAttribute("role", "region");
  root.setAttribute("aria-roledescription", "carousel");
  root.setAttribute("aria-label", "Curved image carousel");
  host.appendChild(root);
  rt.onDestroy(() => root.remove());
  let cards: HTMLElement[] = [];
  let pos = 0;
  let target = 0;
  let lastUser = -99;
  let dragX = 0;
  let dragging = false;
  let moved = 0;

  function build() {
    root.replaceChildren();
    root.style.background = o.background;
    cards = Array.from({ length: o.count }, (_, i) => {
      const c = host.ownerDocument.createElement("div");
      c.className = "card";
      c.setAttribute("role", "group");
      c.setAttribute("aria-label", `Slide ${i + 1} of ${o.count}`);
      const cv = host.ownerDocument.createElement("canvas");
      cv.width = 300;
      cv.height = 400;
      cv.getContext("2d")!.drawImage(photo(i + 7, 300, 400), 0, 0);
      c.appendChild(cv);
      c.insertAdjacentHTML("beforeend", `<b>${String(i + 1).padStart(2, "0")}</b>`);
      c.onclick = () => {
        if (moved < 6) go(i);
      };
      root.appendChild(c);
      return c;
    });
    const nav = host.ownerDocument.createElement("div");
    nav.className = "nav";
    nav.innerHTML = '<button type="button" aria-label="Previous"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5"/></svg></button><button type="button" aria-label="Next"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg></button>';
    (nav.children[0] as HTMLElement).onclick = () => go(Math.round(target) - 1);
    (nav.children[1] as HTMLElement).onclick = () => go(Math.round(target) + 1);
    root.appendChild(nav);
  }
  const go = (n: number) => {
    target = n;
    lastUser = rt.time();
    rt.invalidate();
  };
  build();
  rt.on<PointerEvent>(root, "pointerdown", (e) => {
    dragging = true;
    dragX = e.clientX;
    moved = 0;
  });
  rt.on<PointerEvent>(root, "pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragX;
    dragX = e.clientX;
    moved += Math.abs(dx);
    target -= dx / (root.clientWidth * 0.3);
    pos = target;
    lastUser = rt.time();
    rt.invalidate();
  });
  const up = () => {
    if (dragging) target = Math.round(target);
    dragging = false;
  };
  rt.on(root, "pointerup", up);
  rt.on(root, "pointerleave", up);
  rt.on<WheelEvent>(root, "wheel", (e) => go(Math.round(target) + Math.sign(e.deltaX || e.deltaY)), { passive: true });
  rt.on<KeyboardEvent>(root, "keydown", (e) => {
    if (e.key === "ArrowRight") go(Math.round(target) + 1);
    if (e.key === "ArrowLeft") go(Math.round(target) - 1);
  });
  let next = o.interval;

  rt.raf((t, dt) => {
    if (o.autoplay && !rt.reduced && !dragging && t - lastUser > 3 && t > next) {
      target = Math.round(target) + 1;
      next = t + o.interval;
    }
    pos = lerp(pos, target, 1 - Math.exp(-dt * 7));
    const n = o.count;
    cards.forEach((c, i) => {
      let off = ((((i - pos) % n) + n + n / 2) % n) - n / 2; // shortest signed distance on the loop
      off = clamp(off, -4.5, 4.5);
      const a = off * o.curve;
      const rad = (a * Math.PI) / 180;
      const cw = Math.max(120, Math.min(root.clientWidth * 0.34, 300));
      const step = (cw * o.spacing) / 100;
      const R = o.curve > 1 ? step / Math.sin((o.curve * Math.PI) / 180) : 0; // radius of the arc the cards sit on
      const x = R ? R * Math.sin(rad) : off * step;
      const z = R ? -R * (1 - Math.cos(rad)) : 0;
      c.style.transform = `translate3d(${x.toFixed(1)}px,0,${z.toFixed(1)}px) rotateY(${(-a).toFixed(1)}deg)`;
      c.style.zIndex = String(100 - Math.round(Math.abs(off) * 10));
      c.style.opacity = String(clamp(1.15 - Math.abs(off) * 0.17));
      c.setAttribute("aria-hidden", Math.abs(off) > 2.5 ? "true" : "false");
    });
  });

  return rt.handle<Options>({
    update(n) {
      const rebuild = n.count !== undefined;
      o = { ...o, ...n };
      root.style.background = o.background;
      if (rebuild) build();
    },
    replay() {
      pos = target = 0;
    },
  });
}
