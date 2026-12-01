/**
 * Call-to-action section (variants: band, split, spotlight) for the invented product Fieldnote.
 *  band      - a full-width accent band with a headline and an email capture (demo only)
 *  split     - a card with copy on one side and a generated picture on the other
 *  spotlight - a dark stage where a soft light follows the pointer and lights up the big headline
 */
import { createRuntime, defaultsOf, type Handle, type ParamDef } from "../_lib/runtime";
import { applyTone, BASE_CSS, esc, fillPics, icon, reveal, sectionRoot, TONES, type Tone } from "../_lib/section";

type Variant = "band" | "split" | "spotlight";
export const params: ParamDef[] = [
  { key: "variant", label: "Variant", type: "select", options: ["band", "split", "spotlight"], default: "band" },
  { key: "headline", label: "Headline", type: "text", default: "Give next week a head start." },
  { key: "sub", label: "Sub-headline", type: "text", default: "Start free, invite your team in a minute, and keep the first month of notes forever." },
  { key: "button", label: "Button label", type: "text", default: "Start free" },
  { key: "radius", label: "Spotlight radius (px)", type: "range", min: 100, max: 500, step: 10, default: 260 },
  { key: "tone", label: "Tone", type: "select", options: TONES, default: "light" },
  { key: "accent", label: "Accent", type: "color", default: "#3d5afe" },
];
export interface Options {
  variant: Variant;
  headline: string;
  sub: string;
  button: string;
  radius: number;
  tone: Tone;
  accent: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `${BASE_CSS}
.pb-cta .w{min-height:100%;display:grid;place-items:center;padding:clamp(20px,5vw,64px)}
.pb-cta h2{font-size:clamp(32px,6vw,80px);line-height:.95;letter-spacing:-.035em}
.pb-cta .band{width:100%;max-width:1040px;border-radius:28px;background:var(--ac);color:var(--on-ac);padding:clamp(28px,6vw,72px);text-align:center;position:relative;overflow:hidden}
.pb-cta .band::before,.pb-cta .band::after{content:"";position:absolute;border-radius:50%;background:rgba(255,255,255,.12);width:46%;aspect-ratio:1;animation:pb-cta-dr 14s ease-in-out infinite alternate}
.pb-cta .band::before{left:-10%;top:-40%}.pb-cta .band::after{right:-12%;bottom:-50%;animation-delay:-7s}
@keyframes pb-cta-dr{to{transform:translate(8%,10%) scale(1.15)}}
@media (prefers-reduced-motion:reduce){.pb-cta .band::before,.pb-cta .band::after{animation:none}}
.pb-cta .band>*{position:relative}
.pb-cta .cap{display:flex;gap:8px;max-width:440px;margin:1.6em auto 0}.pb-cta .cap input{border-radius:999px;padding:.9em 1.2em;background:rgba(255,255,255,.95);color:#16150f;border-color:transparent}
.pb-cta .cap .btn{background:var(--fg);color:var(--bg)}
.pb-cta .note{font-size:12px;margin-top:.9em;min-height:1.3em;opacity:.85}
.pb-cta .split{width:100%;max-width:1040px;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);overflow:hidden;border-radius:28px}
@media (max-width:760px){.pb-cta .split{grid-template-columns:1fr}}
.pb-cta .split .tx{padding:clamp(24px,5vw,56px);display:flex;flex-direction:column;justify-content:center;align-items:flex-start}
.pb-cta .split h2{font-size:clamp(28px,4vw,52px)}
.pb-cta .split canvas{width:100%;height:100%;min-height:220px;object-fit:cover;display:block}
.pb-cta .spot{position:relative;width:100%;min-height:100%;display:grid;place-items:center;text-align:center;padding:clamp(24px,6vw,72px);overflow:hidden;cursor:default}
.pb-cta .spot::before{content:"";position:absolute;inset:0;background:radial-gradient(circle var(--r,260px) at var(--mx,50%) var(--my,45%),color-mix(in srgb,var(--ac) 45%,transparent),transparent 70%);transition:opacity .4s}
.pb-cta .spot h2{position:relative;color:color-mix(in srgb,var(--fg) 30%,transparent);background:radial-gradient(circle var(--r,260px) at var(--mx,50%) var(--my,45%),var(--fg),color-mix(in srgb,var(--fg) 28%,transparent) 90%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;max-width:12em;margin:0 auto}
.pb-cta .spot .btn{position:relative;margin-top:1.6em}
`;
const HEADS: Record<Variant, string> = {
  band: "Give next week a head start.",
  split: "Your Monday, already planned.",
  spotlight: "Shine a light on the work that matters.",
};

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-section-cta", css);
  let o: Options = { ...defaults, ...options };
  if (options.variant && options.headline === undefined) o.headline = HEADS[options.variant];
  if (options.variant === "spotlight" && options.tone === undefined) o.tone = "dark";
  const root = sectionRoot(host, "Call to action", "pb-cta");
  rt.onDestroy(() => root.remove());

  function build() {
    applyTone(root, o.tone, o.accent);
    root.style.setProperty("--r", `${o.radius}px`);
    const body =
      o.variant === "band"
        ? `<div class="band rv"><p class="mono" style="opacity:.8">Ready when you are</p><h2 class="serif" style="margin-top:.5em">${esc(o.headline)}</h2><p style="margin:1em auto 0;max-width:32em;opacity:.9">${esc(o.sub)}</p><form class="cap" novalidate><input type="email" aria-label="Work email" placeholder="you@company.com"><button class="btn" type="submit">${esc(o.button)}</button></form><p class="note" role="status" aria-live="polite">No card needed. Demo only: nothing is sent.</p></div>`
        : o.variant === "split"
          ? `<div class="card split rv"><div class="tx"><p class="mono muted">Get started</p><h2 class="serif" style="margin-top:.5em">${esc(o.headline)}</h2><p class="muted" style="margin-top:1em;max-width:28em">${esc(o.sub)}</p><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:1.6em"><a class="btn acc" href="#start">${esc(o.button)} ${icon("arrow", 14)}</a><a class="btn ghost" href="#demo">Book a demo</a></div></div><canvas data-pic="701:640:520"></canvas></div>`
          : `<div class="spot rv"><div><p class="mono muted" style="position:relative">Move your pointer</p><h2 class="serif" style="margin-top:.5em">${esc(o.headline)}</h2><a class="btn acc" href="#start">${esc(o.button)} ${icon("arrow", 14)}</a></div></div>`;
    root.innerHTML = `<div class="w">${body}</div>`;
    fillPics(root);
    reveal(rt, root);
    const f = root.querySelector<HTMLFormElement>("form");
    if (f)
      f.onsubmit = (e) => {
        e.preventDefault();
        const v = f.querySelector<HTMLInputElement>("input")!.value.trim();
        const ok = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
        root.querySelector<HTMLElement>(".note")!.textContent = ok ? `Great. A real form would send ${v} to your signup endpoint.` : "Please enter a valid email address.";
      };
    const sp = root.querySelector<HTMLElement>(".spot");
    if (sp) {
      const mv = (e: PointerEvent) => {
        const r = sp.getBoundingClientRect();
        sp.style.setProperty("--mx", `${e.clientX - r.left}px`);
        sp.style.setProperty("--my", `${e.clientY - r.top}px`);
      };
      sp.addEventListener("pointermove", mv);
    }
  }
  build();

  return rt.handle<Options>({
    update(n) {
      const v = o.variant;
      o = { ...o, ...n };
      if (o.variant !== v) {
        if (n.headline === undefined && o.headline === HEADS[v]) o.headline = HEADS[o.variant];
        if (n.tone === undefined) o.tone = o.variant === "spotlight" ? "dark" : o.tone === "dark" && v === "spotlight" ? "light" : o.tone;
      }
      build();
    },
    replay() {
      root.scrollTop = 0;
      build();
    },
  });
}
