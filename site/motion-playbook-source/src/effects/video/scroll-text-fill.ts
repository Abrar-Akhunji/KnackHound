/**
 * Scroll text fill & progressive highlight (DOM, scroll-driven).
 * A paragraph is pinned while scrolling. Each word (or letter) fills with ink, is swept by a marker highlight,
 * or fades up, in reading order, driven by scroll progress. The text exists once in the DOM as real text.
 */
import { clamp, createRuntime, defaultsOf, type Handle, type ParamDef } from "../_lib/runtime";
import { pinnedStage } from "../_lib/scroll";

export const params: ParamDef[] = [
  { key: "text", label: "Text", type: "text", default: "Motion is not decoration. It is how a page explains itself: where to look first, what changed, and what happens next. Scroll slowly and let the words arrive in order." },
  { key: "mode", label: "Effect", type: "select", options: ["fill", "highlight", "fade"], default: "fill" },
  { key: "unit", label: "Granularity", type: "select", options: ["word", "letter"], default: "word" },
  { key: "softness", label: "Softness (units)", type: "range", min: 1, max: 12, step: 1, default: 4 },
  { key: "size", label: "Font size (% of width)", type: "range", min: 3, max: 8, step: 0.1, default: 5.2 },
  { key: "length", label: "Scroll length (screens)", type: "range", min: 2, max: 8, step: 1, default: 3 },
  { key: "ink", label: "Ink", type: "color", default: "#16150f" },
  { key: "dim", label: "Unread colour", type: "color", default: "#c9c4b6" },
  { key: "marker", label: "Marker colour", type: "color", default: "#ffd84d" },
  { key: "background", label: "Background", type: "color", default: "#f3f0e7" },
];
export interface Options {
  text: string;
  mode: "fill" | "highlight" | "fade";
  unit: "word" | "letter";
  softness: number;
  size: number;
  length: number;
  ink: string;
  dim: string;
  marker: string;
  background: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `
.pb-tf{position:absolute;inset:0;display:grid;place-items:center;padding:6%;box-sizing:border-box}
.pb-tf p{margin:0;max-width:22em;font:400 var(--fs,40px)/1.12 "Instrument Serif",Georgia,serif;letter-spacing:-.01em;text-wrap:balance}
.pb-tf .u{--p:0;display:inline}
.pb-tf.fill .u{background:linear-gradient(90deg,var(--ink) calc(var(--p)*100%),var(--dim) calc(var(--p)*100% + .01%));-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent}
.pb-tf.highlight .u{color:var(--ink);background:linear-gradient(var(--mk),var(--mk)) no-repeat 0 88%/calc(var(--p)*100%) 46%}
.pb-tf.highlight p{color:var(--dim)}
.pb-tf.highlight .u{color:color-mix(in srgb,var(--dim),var(--ink) calc(var(--p)*100%))}
.pb-tf.fade .u{color:var(--ink);opacity:calc(.18 + var(--p)*.82)}
.pb-tf .u.w{white-space:nowrap}
`;

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-scroll-text-fill", css);
  let o: Options = { ...defaults, ...options };
  let prog = 0;
  const popt = { lengthVh: o.length, autoplay: true, speed: 1.4 };
  const pin = pinnedStage(rt, host, popt, (p) => (prog = p));
  const root = host.ownerDocument.createElement("div");
  root.className = "pb-tf";
  const para = host.ownerDocument.createElement("p");
  root.appendChild(para);
  pin.stage.appendChild(root);
  let units: HTMLElement[] = [];
  let last: number[] = [];

  function build() {
    root.className = `pb-tf ${o.mode}`;
    root.style.background = o.background;
    root.style.setProperty("--ink", o.ink);
    root.style.setProperty("--dim", o.dim);
    root.style.setProperty("--mk", o.marker);
    para.replaceChildren();
    units = [];
    const words = o.text.split(/(\s+)/);
    for (const w of words) {
      if (/^\s+$/.test(w) || !w) {
        para.appendChild(host.ownerDocument.createTextNode(" "));
        continue;
      }
      if (o.unit === "word") {
        const s = host.ownerDocument.createElement("span");
        s.className = "u";
        s.textContent = w;
        para.appendChild(s);
        units.push(s);
      } else {
        const wrap = host.ownerDocument.createElement("span");
        wrap.className = "w";
        for (const ch of w) {
          const s = host.ownerDocument.createElement("span");
          s.className = "u";
          s.textContent = ch;
          wrap.appendChild(s);
          units.push(s);
        }
        para.appendChild(wrap);
      }
    }
    last = units.map(() => -1);
    fit();
  }
  function fit() {
    para.style.setProperty("--fs", `${Math.max(16, root.clientWidth * (o.size / 100)).toFixed(1)}px`);
  }
  build();
  rt.resize(fit);

  rt.raf(() => {
    const n = units.length;
    const span = Math.max(1, o.softness);
    const p = clamp((prog - 0.08) / 0.8) * (n + span);
    for (let i = 0; i < n; i++) {
      const v = clamp((p - i) / span);
      const q = Math.round(v * 200) / 200;
      if (q !== last[i]) {
        units[i].style.setProperty("--p", String(q));
        last[i] = q;
      }
    }
  });

  return rt.handle<Options>({
    update(n) {
      const rebuild = n.text !== undefined || n.mode !== undefined || n.unit !== undefined;
      o = { ...o, ...n };
      popt.lengthVh = o.length;
      root.style.background = o.background;
      root.style.setProperty("--ink", o.ink);
      root.style.setProperty("--dim", o.dim);
      root.style.setProperty("--mk", o.marker);
      if (rebuild) build();
      else fit();
    },
    replay() {
      host.ownerDocument.defaultView?.scrollTo({ top: 0 });
    },
  });
}
