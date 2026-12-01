/**
 * Scroll-driven 3D notebook (CSS 3D + a sticky scroll stage).
 * The cover swings open and the pages turn one by one as you scroll. Each sheet has a front and a back face
 * (backface-visibility) and a moving shade, so the turns read as real paper. Idle demo scrubs itself.
 */
import { clamp, createRuntime, defaultsOf, ease, lerp, type Handle, type ParamDef } from "../_lib/runtime";
import { pinnedStage } from "../_lib/scroll";
import { photo } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "title", label: "Cover title", type: "text", default: "Field Notes" },
  { key: "sheets", label: "Sheets", type: "range", min: 3, max: 8, step: 1, default: 5 },
  { key: "length", label: "Scroll length (screens)", type: "range", min: 2, max: 8, step: 1, default: 4 },
  { key: "tilt", label: "Book tilt (deg)", type: "range", min: 0, max: 40, step: 1, default: 18 },
  { key: "cover", label: "Cover colour", type: "color", default: "#1f3a2c" },
  { key: "paper", label: "Paper colour", type: "color", default: "#f6f1e4" },
  { key: "background", label: "Background", type: "color", default: "#dcd5c3" },
];
export interface Options {
  title: string;
  sheets: number;
  length: number;
  tilt: number;
  cover: string;
  paper: string;
  background: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `
.pb-nb{position:absolute;inset:0;display:grid;place-items:center;perspective:1700px;font-family:"Instrument Serif",Georgia,"Times New Roman",serif}
.pb-nb .book{position:relative;width:calc(var(--pw)*2);height:var(--ph);transform-style:preserve-3d;will-change:transform}
.pb-nb .sheet{position:absolute;left:50%;top:0;width:var(--pw);height:var(--ph);transform-origin:0 50%;transform-style:preserve-3d;will-change:transform}
.pb-nb .face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden;padding:7% 8%;box-sizing:border-box;color:#2b2a26}
.pb-nb .face.back{transform:rotateY(180deg)}
.pb-nb .face .sh{position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,rgba(0,0,0,.28),rgba(0,0,0,0) 55%);opacity:var(--sh,0)}
.pb-nb .face.back .sh{background:linear-gradient(270deg,rgba(0,0,0,.28),rgba(0,0,0,0) 55%)}
.pb-nb h3{font-weight:400;font-size:calc(var(--pw)*.1);line-height:1;margin:0 0 .5em}
.pb-nb .mono{font:500 9px/1 "Geist Mono",ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase;opacity:.55}
.pb-nb .ln{height:4px;border-radius:2px;background:currentColor;opacity:.13;margin:7px 0}
.pb-nb canvas{display:block;width:100%;height:34%;object-fit:cover;border-radius:2px;margin:10px 0}
.pb-nb .spine{position:absolute;left:50%;top:0;width:3px;height:100%;background:rgba(0,0,0,.25);transform:translateX(-50%)}
.pb-nb .cv{display:grid;align-content:space-between;color:#f3ecd9}
.pb-nb .cv h3{font-size:calc(var(--pw)*.17)}
.pb-nb .ring{position:absolute;left:-6px;width:12px;height:12px;border-radius:50%;background:#d8d2c0;box-shadow:inset 0 0 0 3px rgba(0,0,0,.25)}
`;

const WORDS = ["Morning light", "Fieldwork", "Specimens", "Weather log", "Maps & routes", "Interviews", "Sketches", "Findings"];

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-scroll-notebook", css);
  let o: Options = { ...defaults, ...options };
  const popt = { lengthVh: o.length, autoplay: true, speed: 1.2 };
  let prog = 0;
  const pin = pinnedStage(rt, host, popt, (p) => (prog = p));
  const scene = host.ownerDocument.createElement("div");
  scene.className = "pb-nb";
  pin.stage.appendChild(scene);
  const book = host.ownerDocument.createElement("div");
  book.className = "book";
  scene.appendChild(book);
  let sheets: { el: HTMLElement; shF: HTMLElement; shB: HTMLElement }[] = [];

  const lines = (n: number, seed: number) => Array.from({ length: n }, (_, i) => `<div class="ln" style="width:${55 + ((seed * 37 + i * 29) % 45)}%"></div>`).join("");
  function face(i: number, side: "f" | "b") {
    const n = i * 2 + (side === "f" ? 1 : 2);
    const d = host.ownerDocument.createElement("div");
    d.className = "face" + (side === "b" ? " back" : "");
    d.style.background = o.paper;
    d.innerHTML = `<div class="mono">${String(n).padStart(2, "0")} · ${WORDS[n % WORDS.length]}</div><h3>${WORDS[(n + 3) % WORDS.length]}</h3>${lines(3, n)}<span class="pic"></span>${lines(5, n + 2)}<div class="sh"></div>`;
    const cv = host.ownerDocument.createElement("canvas");
    cv.width = 320;
    cv.height = 180;
    cv.getContext("2d")!.drawImage(photo(n + 1, 320, 180), 0, 0);
    d.querySelector(".pic")!.replaceWith(cv);
    return d;
  }
  function build() {
    book.replaceChildren();
    sheets = [];
    scene.style.background = o.background;
    pin.stage.style.background = o.background;
    const last = host.ownerDocument.createElement("div");
    last.className = "sheet";
    last.style.transform = "translateZ(-1px)";
    const lf = face(99, "f");
    last.appendChild(lf);
    book.appendChild(last);
    for (let i = 0; i < o.sheets; i++) {
      const el = host.ownerDocument.createElement("div");
      el.className = "sheet";
      let f: HTMLElement;
      if (i === 0) {
        f = host.ownerDocument.createElement("div");
        f.className = "face cv";
        f.style.background = o.cover;
        f.innerHTML = `<div class="mono">Vol. 01</div><h3>${o.title.replace(/</g, "&lt;")}</h3><div class="mono">Motion Playbook</div>` + Array.from({ length: 6 }, (_, k) => `<i class="ring" style="top:${12 + k * 15}%"></i>`).join("") + '<div class="sh"></div>';
      } else f = face(i, "f");
      const b = face(i, "b");
      if (i === 0) b.style.background = o.paper;
      el.append(f, b);
      book.appendChild(el);
      sheets.push({ el, shF: f.querySelector(".sh")!, shB: b.querySelector(".sh")! });
    }
    const spine = host.ownerDocument.createElement("div");
    spine.className = "spine";
    book.appendChild(spine);
    size();
  }
  function size() {
    const w = pin.stage.clientWidth;
    const h = pin.stage.clientHeight;
    const pw = Math.max(120, Math.min(w * 0.4, h * 0.56));
    scene.style.setProperty("--pw", pw + "px");
    scene.style.setProperty("--ph", pw * 1.32 + "px");
  }
  build();
  rt.resize(() => {
    size();
    rt.invalidate();
  });

  let smooth = 0;
  rt.raf((_t, dt) => {
    smooth = lerp(smooth, prog, 1 - Math.exp(-dt * 9));
    const N = o.sheets;
    const open = ease.inOut(clamp(smooth / 0.1));
    const span = 0.86 / N;
    sheets.forEach((s, i) => {
      const local = clamp((smooth - 0.08 - i * span * 0.9) / (span * 1.25));
      const e = ease.inOut(local);
      const ang = -180 * e;
      const z = ang < -90 ? i * 0.9 : (N - i) * 0.9;
      s.el.style.transform = `translateZ(${z.toFixed(1)}px) rotateY(${ang.toFixed(2)}deg)`;
      const shade = Math.sin(e * Math.PI);
      s.shF.style.setProperty("--sh", String(shade * 0.9));
      s.shB.style.setProperty("--sh", String(shade * 0.9));
    });
    const lift = Math.sin(clamp(smooth * 6, 0, Math.PI)) * 0; // reserved for tuning
    book.style.transform = `translateX(${lerp(-25, 0, open)}%) rotateX(${o.tilt}deg) rotateZ(${lerp(-3, 0, open) + lift}deg)`;
  });

  return rt.handle<Options>({
    update(n) {
      const rebuild = n.sheets !== undefined || n.title !== undefined || n.cover !== undefined || n.paper !== undefined;
      o = { ...o, ...n };
      popt.lengthVh = o.length;
      scene.style.background = o.background;
      pin.stage.style.background = o.background;
      if (rebuild) build();
    },
  });
}
