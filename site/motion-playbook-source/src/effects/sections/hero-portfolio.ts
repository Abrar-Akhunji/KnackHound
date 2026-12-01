/**
 * Portfolio hero (variants: collage, folio).
 *  collage - a huge name with picture tiles scattered around it, drifting and parallaxing with the pointer
 *  folio   - a typographic project index; a preview picture follows the pointer between rows
 */
import { clamp, createRuntime, defaultsOf, lerp, type Handle, type ParamDef } from "../_lib/runtime";
import { applyTone, BASE_CSS, esc, fillPics, reveal, sectionRoot, TONES, type Tone } from "../_lib/section";
import { rng } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "variant", label: "Variant", type: "select", options: ["collage", "folio"], default: "collage" },
  { key: "name", label: "Name", type: "text", default: "Ines Calder" },
  { key: "role", label: "Role", type: "text", default: "Art director & image maker" },
  { key: "tiles", label: "Tiles / projects", type: "range", min: 4, max: 9, step: 1, default: 7 },
  { key: "parallax", label: "Pointer parallax", type: "range", min: 0, max: 2, step: 0.05, default: 1 },
  { key: "tone", label: "Tone", type: "select", options: TONES, default: "sand" },
  { key: "accent", label: "Accent", type: "color", default: "#e2572b" },
];
export interface Options {
  variant: "collage" | "folio";
  name: string;
  role: string;
  tiles: number;
  parallax: number;
  tone: Tone;
  accent: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `${BASE_CSS}
.pb-hp .bar{position:absolute;z-index:6;left:0;right:0;top:0;display:flex;justify-content:space-between;align-items:center;padding:clamp(14px,3vw,28px) clamp(18px,4vw,44px)}
.pb-hp .bar nav{display:flex;gap:1.4em}
.pb-hp .bar a{font:500 12px/1 "Geist",sans-serif;text-decoration:none;opacity:.8}
.pb-hp .bar a:hover{opacity:1}
.pb-hp .stage{position:relative;min-height:100%;height:100%;overflow:hidden}
.pb-hp .nm{position:absolute;inset:0;display:grid;place-content:center;text-align:center;z-index:2;pointer-events:none}
.pb-hp .nm h1{font-size:clamp(54px,15vw,230px);line-height:.86;letter-spacing:-.04em;mix-blend-mode:normal}
.pb-hp .nm p{margin-top:1.2em}
.pb-hp .tile{position:absolute;left:0;top:0;z-index:1;border-radius:6px;overflow:hidden;box-shadow:0 14px 34px rgba(0,0,0,.22);will-change:transform;cursor:pointer;transition:box-shadow .3s}
.pb-hp .tile canvas{width:100%;height:100%;display:block;object-fit:cover}
.pb-hp .tile span{position:absolute;left:8px;bottom:6px;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.6);opacity:0;transition:opacity .25s}
.pb-hp .tile:hover,.pb-hp .tile:focus-visible{z-index:5;box-shadow:0 26px 54px rgba(0,0,0,.34);outline:none}
.pb-hp .tile:hover span,.pb-hp .tile:focus-visible span{opacity:1}
.pb-hp .idx{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:0 clamp(18px,5vw,64px);padding-top:56px}
.pb-hp .idx .head{display:flex;justify-content:space-between;margin-bottom:1.4em}
.pb-hp .row{display:grid;grid-template-columns:3.2em 1fr auto auto;gap:1.2em;align-items:baseline;padding:.45em 0;border-top:1px solid var(--line);cursor:pointer;transition:opacity .25s,padding .3s;color:inherit;text-decoration:none;background:none;border-left:0;border-right:0;border-bottom:0;width:100%;text-align:left;font:inherit}
.pb-hp .row:last-child{border-bottom:1px solid var(--line)}
.pb-hp .row h2{font-size:clamp(26px,5.4vw,70px);line-height:1}
.pb-hp .idx:hover .row{opacity:.28}
.pb-hp .idx .row:hover,.pb-hp .idx .row:focus-visible{opacity:1;padding-left:.5em;outline:none}
.pb-hp .prev{position:absolute;z-index:4;left:0;top:0;width:clamp(120px,22vw,260px);aspect-ratio:4/5;pointer-events:none;border-radius:8px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.35);opacity:0;transform:scale(.8);transition:opacity .25s,transform .25s}
.pb-hp .prev.on{opacity:1;transform:scale(1)}
.pb-hp .prev canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .2s}
.pb-hp .prev canvas.on{opacity:1}
`;
const PROJ = ["Harbour Light", "Salt & Paper", "Night Bakery", "Field Radio", "Open Kiln", "Slow Coast", "Tin Roof", "Long Table", "Dry Garden"];
const CAT = ["Identity", "Editorial", "Packaging", "Sound", "Exhibition", "Photography", "Web", "Print", "Film"];

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-section-hero-portfolio", css);
  let o: Options = { ...defaults, ...options };
  const root = sectionRoot(host, "Portfolio hero", "pb-hp");
  rt.onDestroy(() => root.remove());
  let tiles: { el: HTMLElement; bx: number; by: number; z: number; ph: number; rot: number; w: number }[] = [];
  let prev: HTMLElement | null = null;
  const m = { x: 0, y: 0, tx: 0, ty: 0, px: 0, py: 0, tpx: 0, tpy: 0 };

  const bar = () => `<div class="bar"><strong class="serif" style="font-size:22px">${esc(o.name.split(" ")[0] ?? "")}</strong><nav><a href="#work">Work</a><a href="#about">About</a><a href="#contact">Contact</a></nav></div>`;
  function build() {
    applyTone(root, o.tone, o.accent);
    const n = o.tiles;
    tiles = [];
    if (o.variant === "collage") {
      root.innerHTML = `${bar()}<div class="stage"><div class="nm"><h1 class="serif">${esc(o.name)}</h1><p class="mono muted">${esc(o.role)}</p></div>${Array.from({ length: n }, (_, i) => `<figure class="tile" tabindex="0" style="margin:0" aria-label="${PROJ[i % PROJ.length]}"><canvas data-pic="${i * 6 + 140}:360:440"></canvas><span class="mono">${PROJ[i % PROJ.length]}</span></figure>`).join("")}</div>`;
      fillPics(root);
      const r = rng(17);
      root.querySelectorAll<HTMLElement>(".tile").forEach((el, i) => {
        const a = (i / n) * Math.PI * 2 + 0.4;
        const z = 0.6 + r() * 0.8;
        tiles.push({ el, bx: 0.5 + Math.cos(a) * (0.34 + r() * 0.08), by: 0.5 + Math.sin(a) * (0.3 + r() * 0.06), z, ph: r() * 6.28, rot: (r() - 0.5) * 14, w: 0.13 + z * 0.06 });
      });
    } else {
      root.innerHTML = `${bar()}<div class="idx" id="work"><div class="head mono muted"><span>Selected work</span><span>${new Date().getFullYear() - 6}–${new Date().getFullYear()}</span></div>${Array.from({ length: n }, (_, i) => `<button class="row rv" type="button" data-i="${i}"><span class="mono muted">${String(i + 1).padStart(2, "0")}</span><h2 class="serif">${PROJ[i % PROJ.length]}</h2><span class="mono muted">${CAT[i % CAT.length]}</span><span class="mono muted">${2019 + (i % 7)}</span></button>`).join("")}</div><div class="prev" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<canvas data-pic="${i * 6 + 140}:320:400"></canvas>`).join("")}</div>`;
      fillPics(root);
      prev = root.querySelector<HTMLElement>(".prev");
      const cvs = [...root.querySelectorAll<HTMLElement>(".prev canvas")];
      const show = (i: number) => {
        cvs.forEach((c, k) => c.classList.toggle("on", k === i));
        prev?.classList.add("on");
      };
      root.querySelectorAll<HTMLElement>(".row").forEach((row) => {
        const i = Number(row.dataset.i);
        row.addEventListener("pointerenter", () => show(i));
        row.addEventListener("focus", () => {
          show(i);
          const b = row.getBoundingClientRect();
          const rb = root.getBoundingClientRect();
          m.tx = b.right - rb.left - 160;
          m.ty = b.top - rb.top - 40;
        });
        row.addEventListener("pointerleave", () => prev?.classList.remove("on"));
        row.addEventListener("blur", () => prev?.classList.remove("on"));
      });
    }
    reveal(rt, root);
  }
  build();
  rt.on<PointerEvent>(root, "pointermove", (e) => {
    const b = root.getBoundingClientRect();
    m.tx = e.clientX - b.left;
    m.ty = e.clientY - b.top;
    m.tpx = ((e.clientX - b.left) / b.width - 0.5) * 2;
    m.tpy = ((e.clientY - b.top) / b.height - 0.5) * 2;
  });

  rt.raf((t, dt) => {
    const k = 1 - Math.exp(-dt * 6);
    m.x = lerp(m.x, m.tx, k);
    m.y = lerp(m.y, m.ty, k);
    m.px = lerp(m.px, m.tpx, k * 0.6);
    m.py = lerp(m.py, m.tpy, k * 0.6);
    if (o.variant === "collage") {
      const stage = root.querySelector<HTMLElement>(".stage");
      const W = stage?.clientWidth ?? 600;
      const H = stage?.clientHeight ?? 400;
      tiles.forEach((tl) => {
        const w = clamp(tl.w * W, 70, 230);
        const h = w * 1.22;
        const drift = rt.reduced ? 0 : 1;
        const x = tl.bx * W + Math.sin(t * 0.4 + tl.ph) * 10 * tl.z * drift - m.px * o.parallax * 36 * tl.z;
        const y = tl.by * H + Math.cos(t * 0.35 + tl.ph) * 12 * tl.z * drift - m.py * o.parallax * 24 * tl.z;
        tl.el.style.width = `${w.toFixed(0)}px`;
        tl.el.style.height = `${h.toFixed(0)}px`;
        tl.el.style.transform = `translate3d(${(x - w / 2).toFixed(1)}px,${(y - h / 2).toFixed(1)}px,0) rotate(${tl.rot.toFixed(1)}deg)`;
      });
    } else if (prev) {
      prev.style.transform = prev.classList.contains("on") ? `translate3d(${(m.x + 24).toFixed(0)}px,${(m.y - 90).toFixed(0)}px,0) rotate(${(m.px * 3).toFixed(1)}deg)` : `translate3d(${(m.x + 24).toFixed(0)}px,${(m.y - 90).toFixed(0)}px,0) scale(.8)`;
    }
  });

  return rt.handle<Options>({
    update(n) {
      o = { ...o, ...n };
      build();
    },
    replay: build,
  });
}
