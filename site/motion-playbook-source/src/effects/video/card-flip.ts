/**
 * 3D card flip, perspective tilt and staggered card entrance (CSS 3D).
 * Cards rise in one after another, tilt toward the pointer with a moving glare, and flip over (on click or hover)
 * to show a second face. Tilt, flip trigger, stagger and glare are adjustable.
 */
import { clamp, createRuntime, defaultsOf, type Handle, type ParamDef } from "../_lib/runtime";

export const params: ParamDef[] = [
  { key: "count", label: "Cards", type: "range", min: 2, max: 8, step: 1, default: 4 },
  { key: "tilt", label: "Tilt (deg)", type: "range", min: 0, max: 25, step: 1, default: 12 },
  { key: "flip", label: "Flip trigger", type: "select", options: ["click", "hover", "off"], default: "click" },
  { key: "stagger", label: "Entrance stagger (s)", type: "range", min: 0, max: 0.4, step: 0.01, default: 0.12 },
  { key: "glare", label: "Glare", type: "bool", default: true },
  { key: "accent", label: "Accent", type: "color", default: "#ff5a36" },
  { key: "background", label: "Background", type: "color", default: "#14130f" },
];
export interface Options {
  count: number;
  tilt: number;
  flip: "click" | "hover" | "off";
  stagger: number;
  glare: boolean;
  accent: string;
  background: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `
.pb-cf{position:absolute;inset:0;display:grid;gap:3%;padding:7% 5%;box-sizing:border-box;align-content:center;font-family:"Geist",system-ui,sans-serif;perspective:1100px}
.pb-cf .cell{position:relative;aspect-ratio:3/4;min-width:0;max-height:100%;perspective:900px;animation:pb-cf-in .8s cubic-bezier(.2,.8,.2,1) both;animation-delay:var(--d)}
.pb-cf .tilt{position:absolute;inset:0;transform-style:preserve-3d;will-change:transform}
.pb-cf .flip{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .8s cubic-bezier(.3,.8,.2,1)}
.pb-cf .cell.flipped .flip{transform:rotateY(180deg)}
.pb-cf .f{position:absolute;inset:0;border-radius:12px;backface-visibility:hidden;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;padding:12%;box-sizing:border-box;box-shadow:0 18px 40px rgba(0,0,0,.35)}
.pb-cf .front{background:linear-gradient(155deg,var(--c1),var(--c2));color:#fff}
.pb-cf .back{transform:rotateY(180deg);background:#f4f0e6;color:#16150f}
.pb-cf .n{font:500 10px/1 "Geist Mono",monospace;letter-spacing:.12em;text-transform:uppercase;opacity:.8}
.pb-cf h3{margin:0;font:400 clamp(18px,3.4vw,40px)/1 "Instrument Serif",Georgia,serif}
.pb-cf p{margin:.5em 0 0;font:400 clamp(10px,1.2vw,13px)/1.4 "Geist",sans-serif}
.pb-cf .glare{position:absolute;inset:0;pointer-events:none;border-radius:12px;background:radial-gradient(circle at var(--gx,50%) var(--gy,0%),rgba(255,255,255,.4),transparent 55%);opacity:var(--go,0);mix-blend-mode:soft-light;transition:opacity .25s}
.pb-cf .cell:focus-visible{outline:2px solid var(--ac);outline-offset:4px;border-radius:14px}
@keyframes pb-cf-in{from{opacity:0;transform:translateY(40px) rotateX(-18deg)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.pb-cf .cell{animation:none}.pb-cf .flip{transition:none}}
`;
const NAMES = ["Signal", "Canvas", "Ember", "Tidal", "Quill", "Harbor", "Meadow", "Lumen"];
const NOTES = ["Reads the room before it speaks.", "Draws every idea twice.", "Warm on the outside, precise inside.", "Moves with the current.", "Edits until it sings.", "Keeps the lights on.", "Grows when left alone.", "Always on, never loud."];

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-card-flip", css);
  let o: Options = { ...defaults, ...options };
  const root = host.ownerDocument.createElement("div");
  root.className = "pb-cf";
  root.setAttribute("role", "list");
  host.appendChild(root);
  rt.onDestroy(() => root.remove());

  function build() {
    root.replaceChildren();
    root.style.background = o.background;
    root.style.setProperty("--ac", o.accent);
    root.style.gridTemplateColumns = `repeat(${Math.min(o.count, root.clientWidth < 520 ? 2 : 4)},minmax(0,1fr))`;
    for (let i = 0; i < o.count; i++) {
      const hue = 12 + i * 47;
      const cell = host.ownerDocument.createElement("div");
      cell.className = "cell";
      cell.tabIndex = 0;
      cell.setAttribute("role", "listitem");
      cell.setAttribute("aria-label", `${NAMES[i % NAMES.length]} card. ${o.flip === "off" ? "" : "Press Enter to flip."}`);
      cell.style.setProperty("--d", `${(i * o.stagger).toFixed(2)}s`);
      cell.style.setProperty("--c1", `hsl(${hue} 78% 56%)`);
      cell.style.setProperty("--c2", `hsl(${hue + 40} 70% 32%)`);
      cell.innerHTML = `<div class="tilt"><div class="flip"><div class="f front"><span class="n">№ ${String(i + 1).padStart(2, "0")}</span><h3>${NAMES[i % NAMES.length]}</h3><div class="glare"></div></div><div class="f back"><span class="n">About</span><div><h3>${NAMES[i % NAMES.length]}</h3><p>${NOTES[i % NOTES.length]}</p></div></div></div></div>`;
      const tilt = cell.querySelector<HTMLElement>(".tilt")!;
      const glare = cell.querySelector<HTMLElement>(".glare")!;
      let tx = 0;
      let ty = 0;
      let cx = 0;
      let cy = 0;
      let on = false;
      const apply = () => {
        cx += (tx - cx) * 0.2;
        cy += (ty - cy) * 0.2;
        tilt.style.transform = `rotateX(${(-cy * o.tilt).toFixed(2)}deg) rotateY(${(cx * o.tilt).toFixed(2)}deg)`;
        if (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002) requestAnimationFrame(apply);
      };
      cell.addEventListener("pointermove", (e) => {
        const b = cell.getBoundingClientRect();
        tx = clamp(((e.clientX - b.left) / b.width - 0.5) * 2, -1, 1);
        ty = clamp(((e.clientY - b.top) / b.height - 0.5) * 2, -1, 1);
        glare.style.setProperty("--gx", `${((tx + 1) * 50).toFixed(1)}%`);
        glare.style.setProperty("--gy", `${((ty + 1) * 50).toFixed(1)}%`);
        cell.style.setProperty("--go", o.glare ? "1" : "0");
        glare.style.opacity = o.glare ? "1" : "0";
        if (!on) {
          on = true;
          if (o.flip === "hover") cell.classList.add("flipped");
        }
        requestAnimationFrame(apply);
      });
      cell.addEventListener("pointerleave", () => {
        tx = ty = 0;
        on = false;
        glare.style.opacity = "0";
        if (o.flip === "hover") cell.classList.remove("flipped");
        requestAnimationFrame(apply);
      });
      const toggle = () => o.flip === "click" && cell.classList.toggle("flipped");
      cell.addEventListener("click", toggle);
      cell.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (o.flip !== "off") cell.classList.toggle("flipped");
        }
      });
      root.appendChild(cell);
    }
  }
  build();
  rt.resize(() => {
    root.style.gridTemplateColumns = `repeat(${Math.min(o.count, root.clientWidth < 520 ? 2 : 4)},minmax(0,1fr))`;
  });

  return rt.handle<Options>({
    update(n) {
      o = { ...o, ...n };
      build();
    },
    replay: build,
  });
}
