/**
 * Scroll story: signal coming into focus (variants: signal, transmission).
 *  signal       - a picture buried in static clears as you scroll while a tuner needle sweeps across a dial
 *  transmission - a dark stage where a decode line sweeps down, turning falling glyphs into the picture
 * Canvas 2D, pinned with CSS sticky inside the section's own scroller. All pictures and copy are generated or invented.
 */
import { createRuntime, defaultsOf, clamp, lerp, type Handle, type ParamDef } from "../_lib/runtime";
import { photo, rng } from "../_lib/art";
import { applyTone, BASE_CSS, cover, esc, fitCanvas, SCENE_CSS, sectionRoot, stickyScene, TONES, type Tone } from "../_lib/section";

export const params: ParamDef[] = [
  { key: "variant", label: "Variant", type: "select", options: ["signal", "transmission"], default: "signal" },
  { key: "headline", label: "Headline", type: "text", default: "Faint at first, then clear." },
  { key: "length", label: "Scroll length (screens)", type: "range", min: 2, max: 8, step: 0.5, default: 4 },
  { key: "autoplay", label: "Scrub by itself", type: "bool", default: true },
  { key: "speed", label: "Auto speed", type: "range", min: 0.3, max: 3, step: 0.1, default: 1 },
  { key: "grain", label: "Static size (px)", type: "range", min: 2, max: 10, step: 1, default: 4 },
  { key: "tone", label: "Tone", type: "select", options: TONES, default: "sand" },
  { key: "accent", label: "Accent", type: "color", default: "#e2582d" },
];
export interface Options {
  variant: "signal" | "transmission";
  headline: string;
  length: number;
  autoplay: boolean;
  speed: number;
  grain: number;
  tone: Tone;
  accent: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `${BASE_CSS}${SCENE_CSS}
.pb-sf .stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.pb-sf .ov h1{text-shadow:0 2px 24px rgba(0,0,0,.35)}
.pb-sf .cap{text-shadow:0 1px 12px rgba(0,0,0,.5)}
.pb-sf .cap span{display:block;transition:opacity .5s}
.pb-sf .dial{position:relative;height:34px;margin-top:14px;border-top:1px solid rgba(255,255,255,.6)}
.pb-sf .dial i{position:absolute;top:0;width:1px;height:8px;background:rgba(255,255,255,.7)}
.pb-sf .dial i:nth-child(5n){height:16px}
.pb-sf .needle{position:absolute;top:-4px;width:2px;height:30px;background:var(--ac);box-shadow:0 0 12px var(--ac);left:0}
.pb-sf .read{display:flex;justify-content:space-between;margin-top:8px}
`;
const CAPS = {
  signal: ["Hold still. Something is coming through the noise.", "Edges first, then the sky, then the small details.", "In focus. Nothing was added, only the static left."],
  transmission: ["Listening on an empty channel.", "Fragments arrive out of order and fall into place.", "Decoded. The picture was there the whole time."],
};

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-section-story-focus", css);
  let o: Options = { ...defaults, ...options };
  const root = sectionRoot(host, "Scroll story: focus", "pb-sf");
  rt.onDestroy(() => root.remove());
  const doc = host.ownerDocument;
  let img = photo(o.variant === "signal" ? 33 : 41, 960, 640);
  const noiseC = doc.createElement("canvas");
  let nCtx: CanvasRenderingContext2D;
  let noise = new Float32Array(0);
  let cv!: HTMLCanvasElement;
  let ctx!: CanvasRenderingContext2D;
  let needle!: HTMLElement;
  let read!: HTMLElement;
  let capEls: HTMLElement[] = [];
  let capIdx = -1;
  const glyphs = "01ABCDEF<>/+=:;#";
  const rnd = rng(5);
  const cols: number[] = Array.from({ length: 80 }, () => rnd());

  function build() {
    applyTone(root, o.tone, o.accent);
    const caps = CAPS[o.variant];
    root.innerHTML = `<div class="track"><div class="stage"><canvas></canvas><div class="ov"><h1 class="serif">${esc(o.headline)}</h1><div><p class="cap">${caps.map((c) => `<span style="opacity:0">${c}</span>`).join("")}</p><div class="dial" aria-hidden="true">${Array.from({ length: 41 }, (_, i) => `<i style="left:${(i / 40) * 100}%"></i>`).join("")}<div class="needle"></div></div><div class="read mono"><span>${o.variant === "signal" ? "88.0" : "CH 00"}</span><span class="rd"></span><span>${o.variant === "signal" ? "108.0" : "CH 99"}</span></div></div></div></div></div><div class="after"><p class="mono muted">End of the story</p><h2 class="serif" style="margin-top:.5em">Scroll back up to hear it again.</h2></div>`;
    cv = root.querySelector("canvas")!;
    ctx = cv.getContext("2d")!;
    needle = root.querySelector(".needle")!;
    read = root.querySelector(".rd")!;
    capEls = [...root.querySelectorAll<HTMLElement>(".cap span")];
    capIdx = -1;
    noise = new Float32Array(0);
  }

  function draw(p: number, t: number) {
    const { w, h, dpr } = fitCanvas(cv);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const k = Math.max(2, o.grain);
    const gw = Math.ceil(w / k);
    const gh = Math.ceil(h / k);
    if (noise.length !== gw * gh) {
      const r = rng(9);
      noise = Float32Array.from({ length: gw * gh }, () => r());
      noiseC.width = gw;
      noiseC.height = gh;
      nCtx = noiseC.getContext("2d")!;
    }
    const e = p * p * (3 - 2 * p);
    if (o.variant === "signal") {
      ctx.fillStyle = "#15130e";
      ctx.fillRect(0, 0, w, h);
      cover(ctx, img, 0, 0, w, h);
      // static: cells stay noisy while their random value is above the reveal threshold
      const id = nCtx.createImageData(gw, gh);
      const th = e * 1.08;
      for (let i = 0; i < noise.length; i++) {
        const n = noise[i];
        const flick = (n * 7.3 + t * 9) % 1;
        const on = n > th ? 1 : Math.max(0, 1 - (th - n) * 7);
        const g = 40 + flick * 190;
        id.data[i * 4] = g;
        id.data[i * 4 + 1] = g;
        id.data[i * 4 + 2] = g * 0.92;
        id.data[i * 4 + 3] = 255 * on;
      }
      nCtx.putImageData(id, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(noiseC, 0, 0, gw * k, gh * k);
      ctx.imageSmoothingEnabled = true;
      // slow vertical hold roll while the signal is weak
      const roll = (1 - e) * 24 * Math.sin(t * 3);
      ctx.fillStyle = `rgba(0,0,0,${0.18 * (1 - e)})`;
      ctx.fillRect(0, ((t * 80) % (h + 40)) - 20 + roll, w, 20);
    } else {
      ctx.fillStyle = "#070806";
      ctx.fillRect(0, 0, w, h);
      const head = e * (h + 40) - 20;
      // decoded part
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, Math.max(0, head));
      ctx.clip();
      cover(ctx, img, 0, 0, w, h);
      ctx.restore();
      // undecoded glyph rain below the head
      ctx.font = `${k * 3 + 6}px "Geist Mono", monospace`;
      const cw = k * 3 + 8;
      const n = Math.ceil(w / cw);
      for (let c = 0; c < n; c++) {
        const sp = 40 + cols[c % cols.length] * 120;
        const off = (t * sp + cols[c % cols.length] * 999) % (h + 120);
        for (let j = 0; j < 8; j++) {
          const y = off - j * (cw + 2);
          if (y < head || y > h) continue;
          ctx.fillStyle = j ? `rgba(120,230,160,${0.55 - j * 0.06})` : "#d8ffe6";
          ctx.fillText(glyphs[(c * 7 + j * 3 + Math.floor(t * 8 + c)) % glyphs.length], c * cw, y);
        }
      }
      // sweep line with a split chroma edge
      if (p > 0.001 && p < 0.999) {
        ctx.fillStyle = o.accent;
        ctx.globalAlpha = 0.9;
        ctx.fillRect(0, head, w, 2);
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = "#4df";
        ctx.fillRect(0, head - 4, w, 2);
        ctx.fillStyle = "#f4a";
        ctx.fillRect(0, head + 4, w, 2);
        ctx.globalAlpha = 1;
      }
    }
    needle.style.left = `${lerp(2, 98, e)}%`;
    const pct = Math.round(e * 100);
    read.textContent = o.variant === "signal" ? `${(88 + e * 20).toFixed(1)} MHz · ${pct}%` : `DECODING ${String(pct).padStart(3, "0")}%`;
    const idx = p < 0.34 ? 0 : p < 0.7 ? 1 : 2;
    if (idx !== capIdx) {
      capIdx = idx;
      capEls.forEach((el, i) => (el.style.opacity = i === idx ? "1" : "0"));
      capEls.forEach((el, i) => (el.style.display = i === idx ? "block" : "none"));
    }
  }

  build();
  const scene = { length: o.length, autoplay: o.autoplay, speed: o.speed };
  stickyScene(rt, root, () => root.querySelector<HTMLElement>(".track")!, scene, (p, t) => draw(clamp(p), t));
  rt.resize(() => rt.invalidate());

  return rt.handle<Options>({
    update(n) {
      const prev = o;
      o = { ...o, ...n };
      scene.length = o.length;
      scene.autoplay = o.autoplay;
      scene.speed = o.speed;
      if (o.variant !== prev.variant) {
        img = photo(o.variant === "signal" ? 33 : 41, 960, 640);
        const top = root.scrollTop;
        build();
        root.scrollTop = top;
      } else {
        applyTone(root, o.tone, o.accent);
        const h1 = root.querySelector("h1");
        if (h1) h1.textContent = o.headline;
      }
      noise = new Float32Array(0);
    },
    replay() {
      root.scrollTop = 0;
    },
  });
}
