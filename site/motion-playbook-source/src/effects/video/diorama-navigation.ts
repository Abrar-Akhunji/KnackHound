/**
 * Paper-cut diorama navigation (CSS 3D).
 * Six cut-paper layers sit at different depths. The camera pushes through them between three stations
 * (Meadow, Village, Peaks); layers that pass the lens fade out. The pointer adds parallax and a gentle orbit,
 * a button row (or drag / arrow keys) flies to a station, and an idle tour visits them in turn.
 */
import { clamp, createRuntime, defaultsOf, lerp, type Handle, type ParamDef } from "../_lib/runtime";
import { rng } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "station", label: "Station", type: "select", options: ["Meadow", "Village", "Peaks"], default: "Meadow" },
  { key: "tour", label: "Auto tour", type: "bool", default: true },
  { key: "depth", label: "Layer spacing", type: "range", min: 0.6, max: 1.6, step: 0.05, default: 1 },
  { key: "parallax", label: "Pointer parallax", type: "range", min: 0, max: 2, step: 0.05, default: 1 },
  { key: "seed", label: "Landscape seed", type: "range", min: 1, max: 40, step: 1, default: 7 },
  { key: "mood", label: "Palette", type: "select", options: ["dawn", "meadow", "dusk"], default: "dawn" },
];
export interface Options {
  station: "Meadow" | "Village" | "Peaks";
  tour: boolean;
  depth: number;
  parallax: number;
  seed: number;
  mood: "dawn" | "meadow" | "dusk";
}
export const defaults = defaultsOf<Options>(params);
export const css = `
.pb-dn{position:absolute;inset:0;overflow:hidden;perspective:900px;perspective-origin:50% 45%;touch-action:pan-y;font-family:"Geist",system-ui,sans-serif}
.pb-dn .world{position:absolute;inset:0;transform-style:preserve-3d;will-change:transform}
.pb-dn .layer{position:absolute;left:-30%;width:160%;bottom:-8%;height:92%;will-change:transform,opacity;filter:drop-shadow(0 -6px 10px rgba(0,0,0,.18))}
.pb-dn .layer svg{width:100%;height:100%;display:block}
.pb-dn .hud{position:absolute;left:0;right:0;bottom:14px;display:flex;gap:8px;justify-content:center;z-index:5}
.pb-dn .hud button{border:1px solid rgba(255,255,255,.7);background:rgba(20,20,18,.45);color:#fff;border-radius:99px;padding:7px 14px;font:500 12px/1 inherit;cursor:pointer;backdrop-filter:blur(6px)}
.pb-dn .hud button[aria-pressed=true]{background:#fff;color:#161614}
.pb-dn .cap{position:absolute;left:0;right:0;top:11%;text-align:center;color:#fff;z-index:4;pointer-events:none;text-shadow:0 2px 24px rgba(0,0,0,.3)}
.pb-dn .cap b{display:block;font:400 clamp(34px,8vw,88px)/1 "Instrument Serif",Georgia,serif;letter-spacing:-.02em}
.pb-dn .cap span{font:500 11px/1 "Geist Mono",monospace;letter-spacing:.16em;text-transform:uppercase;opacity:.85}
`;

const STATIONS = ["Meadow", "Village", "Peaks"] as const;
const CAMZ = [0, 330, 640];
const CAP = { Meadow: "Where the paper begins", Village: "A town cut from folded sheets", Peaks: "The last ridge" };
const PAL = {
  dawn: ["#f6d9b8", "#e8b59a", "#c98f8f", "#8f7a9e", "#5d6a8c", "#3b4d63"],
  meadow: ["#d7ecf2", "#a9d3c4", "#7fb887", "#5b9a6a", "#3f7a55", "#26523d"],
  dusk: ["#f1b58c", "#d98a8f", "#a96aa0", "#6c5090", "#43397a", "#241f4d"],
};

function ridge(r: () => number, base: number, amp: number, n: number) {
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) pts.push([(i / n) * 1000, base - (Math.sin(i * 0.9 + r() * 2) * 0.5 + 0.5) * amp - r() * amp * 0.4]);
  return pts;
}
const poly = (pts: [number, number][]) => pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(0) + " " + p[1].toFixed(0)).join("") + "L1000 400L0 400Z";

function layerSvg(k: number, col: string, seed: number): string {
  const r = rng(seed * 31 + k * 7);
  const lit = "rgba(255,255,255,.28)";
  const base = [150, 190, 215, 255, 290, 340][k];
  const amp = [50, 70, 55, 30, 40, 55][k];
  const top = ridge(r, base, amp, 14 + k * 2);
  let extra = "";
  if (k === 2) for (let i = 0; i < 22; i++) { const x = 20 + r() * 960, y = base - amp * 0.2 + r() * 70, s = 14 + r() * 16; extra += `<path d="M${x} ${y}l${s * 0.6} ${s * 1.8}h${-s * 1.2}zM${x} ${y - s * 0.7}l${s * 0.45} ${s * 1.4}h${-s * 0.9}z" fill="${col}" opacity=".9"/>`; }
  if (k === 3) for (let i = 0; i < 7; i++) { const x = 60 + i * 130 + r() * 40, y = base - 14 + r() * 24, w = 46 + r() * 20; extra += `<path d="M${x} ${y}h${w}v${-w * 0.7}l${-w / 2} ${-w * 0.5}l${-w / 2} ${w * 0.5}z" fill="${i % 2 ? "#f4e8d3" : "#efd9bb"}"/><path d="M${x - 6} ${y - w * 0.7}l${w / 2 + 6} ${-w * 0.55}l${w / 2 + 6} ${w * 0.55}z" fill="${i % 3 ? "#b8553d" : "#8c3f3a"}"/><rect x="${x + w * 0.38}" y="${y - w * 0.4}" width="${w * 0.24}" height="${w * 0.4}" fill="#6b4a3a"/>`; }
  if (k === 4) for (let i = 0; i < 30; i++) { const x = r() * 1000, y = base + 10 + r() * 60; extra += `<path d="M${x} ${y}q4 -22 9 0q-3 -14 -9 0z" fill="rgba(0,0,0,.15)"/>`; }
  if (k === 5) for (let i = 0; i < 9; i++) { const x = r() * 1000, y = 300 + r() * 90, s = 50 + r() * 60; extra += `<path d="M${x} ${y}q${s * 0.5} ${-s} ${s} 0q${-s * 0.5} ${-s * 0.35} ${-s} 0z" fill="${col}"/>`; }
  const stroke = top.map((p, i) => (i ? "L" : "M") + p[0].toFixed(0) + " " + p[1].toFixed(0)).join("");
  return `<svg viewBox="0 0 1000 400" preserveAspectRatio="none" aria-hidden="true"><path d="${poly(top)}" fill="${col}"/>${extra}<path d="${stroke}" fill="none" stroke="${lit}" stroke-width="2"/></svg>`;
}

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-diorama-navigation", css);
  let o: Options = { ...defaults, ...options };
  const root = host.ownerDocument.createElement("div");
  root.className = "pb-dn";
  root.setAttribute("role", "region");
  root.setAttribute("aria-label", "Paper diorama, three stations");
  const world = host.ownerDocument.createElement("div");
  world.className = "world";
  const cap = host.ownerDocument.createElement("div");
  cap.className = "cap";
  cap.setAttribute("aria-live", "polite");
  const hud = host.ownerDocument.createElement("div");
  hud.className = "hud";
  root.append(world, cap, hud);
  host.appendChild(root);
  rt.onDestroy(() => root.remove());

  let layers: HTMLElement[] = [];
  const Z = [-1500, -1180, -880, -600, -340, -140];
  let cam = CAMZ[STATIONS.indexOf(o.station)];
  let target = cam;
  let lastUser = -99;
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };

  function build() {
    world.replaceChildren();
    const pal = PAL[o.mood];
    root.style.background = `linear-gradient(180deg, ${pal[0]}, ${pal[1]} 60%)`;
    layers = pal.map((col, k) => {
      const d = host.ownerDocument.createElement("div");
      d.className = "layer";
      d.innerHTML = layerSvg(k, col, o.seed);
      if (k === 0) { d.style.filter = "none"; d.style.height = "100%"; d.style.bottom = "0"; }
      world.appendChild(d);
      return d;
    });
    hud.replaceChildren();
    STATIONS.forEach((s, i) => {
      const b = host.ownerDocument.createElement("button");
      b.type = "button";
      b.textContent = s;
      b.onclick = () => fly(i, true);
      hud.appendChild(b);
    });
    paint();
  }
  const idx = () => Math.round(clamp(target / CAMZ[2]) * 2);
  function fly(i: number, user = false) {
    target = CAMZ[i];
    if (user) lastUser = rt.time();
    paint();
  }
  function paint() {
    const i = idx();
    [...hud.children].forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    cap.innerHTML = `<span>Station 0${i + 1} / 03</span><b></b>`;
    cap.querySelector("b")!.textContent = STATIONS[i];
    cap.insertAdjacentHTML("beforeend", `<span style="display:block;margin-top:10px;letter-spacing:.06em;text-transform:none;font-size:13px">${CAP[STATIONS[i]]}</span>`);
  }
  build();
  rt.on<PointerEvent>(root, "pointermove", (e) => {
    const r = root.getBoundingClientRect();
    ptr.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
    ptr.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
    rt.invalidate();
  });
  rt.on(root, "pointerleave", () => (ptr.x = ptr.y = 0));
  let dragY = 0;
  rt.on<PointerEvent>(root, "pointerdown", (e) => (dragY = e.clientX));
  rt.on<PointerEvent>(root, "pointerup", (e) => {
    const dx = e.clientX - dragY;
    if (Math.abs(dx) > 50 && (e.target as HTMLElement).tagName !== "BUTTON") fly(clamp(idx() + (dx < 0 ? 1 : -1), 0, 2), true);
  });
  rt.on<KeyboardEvent>(root, "keydown", (e) => {
    if (e.key === "ArrowRight") fly(clamp(idx() + 1, 0, 2), true);
    if (e.key === "ArrowLeft") fly(clamp(idx() - 1, 0, 2), true);
  });
  root.tabIndex = 0;
  let tourAt = 5;

  rt.raf((t, dt) => {
    if (o.tour && !rt.reduced && t > tourAt && t - lastUser > 8) {
      fly((idx() + 1) % 3);
      tourAt = t + 5.5;
    }
    cam = lerp(cam, target, 1 - Math.exp(-dt * 2.6));
    ptr.sx = lerp(ptr.sx, ptr.x, 1 - Math.exp(-dt * 5));
    ptr.sy = lerp(ptr.sy, ptr.y, 1 - Math.exp(-dt * 5));
    const bob = rt.reduced ? 0 : Math.sin(t * 0.6) * 6;
    world.style.transform = `translate3d(${(-ptr.sx * 40 * o.parallax).toFixed(1)}px,${(-ptr.sy * 16 * o.parallax + bob).toFixed(1)}px,${cam.toFixed(1)}px) rotateY(${(ptr.sx * 4 * o.parallax).toFixed(2)}deg) rotateX(${(-ptr.sy * 2.5 * o.parallax).toFixed(2)}deg)`;
    layers.forEach((l, k) => {
      const z = Z[k] * o.depth;
      const eye = z + cam; // distance towards the lens
      const fade = k === 0 ? 1 : clamp(1 - (eye - 360) / 300);
      l.style.transform = `translateZ(${z.toFixed(0)}px)`;
      l.style.opacity = fade.toFixed(3);
      l.style.visibility = fade <= 0.01 ? "hidden" : "visible";
    });
  });

  return rt.handle<Options>({
    update(n) {
      const rebuild = n.seed !== undefined || n.mood !== undefined;
      o = { ...o, ...n };
      if (n.station) fly(STATIONS.indexOf(o.station), true);
      if (rebuild) build();
    },
    replay() {
      cam = 0;
      target = 0;
      lastUser = -99;
      paint();
    },
  });
}
