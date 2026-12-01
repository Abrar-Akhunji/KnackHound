/**
 * Prompt hero (variants: parlor, horizon, murmur).
 *  parlor  - a centred headline over a prompt box with a typing placeholder and suggestion chips
 *  horizon - a layered sunset landscape with a glass prompt bar floating at the bottom
 *  murmur  - dark stage with a breathing ring visualiser and a simulated "listening" button
 * All responses are canned demo text; nothing is sent anywhere and no microphone is used.
 */
import { createRuntime, defaultsOf, lerp, type Handle, type ParamDef } from "../_lib/runtime";
import { applyTone, BASE_CSS, esc, reveal, sectionRoot, TONES, type Tone } from "../_lib/section";

export const params: ParamDef[] = [
  { key: "variant", label: "Variant", type: "select", options: ["parlor", "horizon", "murmur"], default: "parlor" },
  { key: "headline", label: "Headline", type: "text", default: "Ask for anything worth making" },
  { key: "placeholder", label: "Placeholder prompts (separate with |)", type: "text", default: "Plan a three-day trip to Lisbon|Draft a friendly launch email|Explain tides to a ten year old" },
  { key: "tone", label: "Tone", type: "select", options: TONES, default: "light" },
  { key: "accent", label: "Accent", type: "color", default: "#5b4bff" },
];
export interface Options {
  variant: "parlor" | "horizon" | "murmur";
  headline: string;
  placeholder: string;
  tone: Tone;
  accent: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `${BASE_CSS}
.pb-hr{display:grid;place-items:center}
.pb-hr .c{width:min(720px,92%);margin:auto;text-align:center;padding:clamp(40px,8vh,96px) 0;position:relative;z-index:2}
.pb-hr h1{font-size:clamp(36px,7vw,92px);line-height:.95;text-wrap:balance}
.pb-hr .badge{display:inline-flex;gap:.6em;align-items:center;border:1px solid var(--line);border-radius:999px;padding:.5em 1em;margin-bottom:1.6em}
.pb-hr .badge i{width:7px;height:7px;border-radius:50%;background:var(--ac);box-shadow:0 0 10px var(--ac)}
.pb-hr form{margin:2em auto 0;display:flex;gap:8px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:999px;padding:6px 6px 6px 22px;box-shadow:0 18px 50px rgba(0,0,0,.12);max-width:600px}
.pb-hr form input{border:0;padding:.7em 0;background:transparent;outline:none;border-radius:0}
.pb-hr form input::placeholder{color:var(--muted)}
.pb-hr form:focus-within{box-shadow:0 0 0 2px var(--ac),0 18px 50px rgba(0,0,0,.14)}
.pb-hr .chips{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:1.2em}
.pb-hr .ans{margin:1.6em auto 0;text-align:left;max-width:600px;padding:1.2em 1.4em;min-height:6em}
.pb-hr .ans p{font-size:14px;line-height:1.6}
.pb-hr .ans .mono{display:block;margin-bottom:.8em}
.pb-hr.horizon{background:linear-gradient(180deg,#1b1740 0%,#7a3a78 38%,#f08a5d 62%,#ffd29a 80%)}
.pb-hr.horizon{color:#fff7ec}
.pb-hr .sun{position:absolute;left:50%;top:58%;width:22vmin;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#fff6d8,#ffd58a 55%,#ff9a62);transform:translate(-50%,-50%);box-shadow:0 0 90px 30px rgba(255,190,120,.5);will-change:transform}
.pb-hr .hill{position:absolute;left:-5%;right:-5%;bottom:-2px;will-change:transform}
.pb-hr .hill svg{display:block;width:100%;height:auto}
.pb-hr.horizon form{background:rgba(255,255,255,.14);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-color:rgba(255,255,255,.3);box-shadow:0 18px 50px rgba(0,0,0,.25)}
.pb-hr.horizon form input::placeholder{color:rgba(255,247,236,.7)}
.pb-hr.horizon .badge,.pb-hr.horizon .chip{border-color:rgba(255,255,255,.35);color:#fff7ec}
.pb-hr.horizon .ans{background:rgba(20,10,30,.45);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-color:rgba(255,255,255,.2)}
.pb-hr canvas.viz{position:absolute;inset:0;width:100%;height:100%;display:block}
.pb-hr .mic{margin:2em auto 0;width:68px;height:68px;border-radius:50%;border:0;cursor:pointer;background:var(--ac);color:var(--on-ac);display:grid;place-items:center;position:relative}
.pb-hr .mic svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
.pb-hr .mic[aria-pressed="true"]::after{content:"";position:absolute;inset:-8px;border-radius:50%;border:2px solid var(--ac);animation:pb-hr-ping 1.4s ease-out infinite}
.pb-hr .tr{min-height:3.2em;margin:1.4em auto 0;max-width:560px;font-size:15px;line-height:1.6}
@keyframes pb-hr-ping{from{transform:scale(.9);opacity:.9}to{transform:scale(1.5);opacity:0}}
@media (prefers-reduced-motion:reduce){.pb-hr .mic::after{animation:none}}
`;
const REPLY = ["Here is a first draft to react to. Treat it as clay, not a verdict.", "Start with the one sentence you would say out loud, then add detail only where a reader would ask a question.", "Keep a short list of things you are unsure about and check those first."];
const WORDS = "the tide pulls everything toward a quieter shore and we keep listening".split(" ");

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-section-hero-prompt", css);
  let o: Options = { ...defaults, ...options };
  const root = sectionRoot(host, "Prompt hero", "pb-hr");
  rt.onDestroy(() => root.remove());
  let ph: string[] = [];
  let phTimer = 0;
  let typed = 0;
  let listening = false;
  let words = 0;
  let level = 0;
  let wordT = 0;
  const m = { x: 0, y: 0 };

  const pickPh = () => (ph = o.placeholder.split("|").map((s) => s.trim()).filter(Boolean));
  function build() {
    pickPh();
    root.className = `pb-sx pb-hr ${o.variant}`;
    applyTone(root, o.variant === "horizon" ? "dark" : o.variant === "murmur" ? "ink" : o.tone, o.accent);
    const hills = o.variant === "horizon" ? `<div class="sun" aria-hidden="true"></div><div class="hill" data-d="14" aria-hidden="true"><svg viewBox="0 0 1000 220" preserveAspectRatio="none"><path d="M0 120 C150 60 260 150 420 100 S700 40 1000 110 V220 H0Z" fill="#6a2f6e"/></svg></div><div class="hill" data-d="30" aria-hidden="true"><svg viewBox="0 0 1000 200" preserveAspectRatio="none"><path d="M0 130 C120 90 300 170 500 120 S820 80 1000 140 V200 H0Z" fill="#3b1c4c"/></svg></div><div class="hill" data-d="52" aria-hidden="true"><svg viewBox="0 0 1000 160" preserveAspectRatio="none"><path d="M0 100 C200 150 380 60 560 110 S860 150 1000 90 V160 H0Z" fill="#1b0f2c"/></svg></div>` : "";
    const viz = o.variant === "murmur" ? `<canvas class="viz" aria-hidden="true"></canvas>` : "";
    const form = `<form class="rv" role="search" aria-label="Prompt"><input name="q" type="text" autocomplete="off" aria-label="Your prompt" placeholder=""><button class="btn acc" type="submit">Send</button></form><div class="chips rv" data-i="2">${ph.slice(0, 3).map((p) => `<button class="chip" type="button">${esc(p)}</button>`).join("")}</div><div class="ans card rv" data-i="3" aria-live="polite" hidden></div>`;
    const mic = `<button class="mic rv" type="button" aria-pressed="false" aria-label="Start simulated listening"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button><div class="tr" aria-live="polite"></div><p class="mono muted">Simulated · no microphone is used</p>`;
    root.innerHTML = `${hills}${viz}<div class="c"><span class="badge mono rv"><i></i>${o.variant === "murmur" ? "Voice mode" : "New · v2.0"}</span><h1 class="serif rv" data-i="1">${esc(o.headline)}</h1>${o.variant === "murmur" ? mic : form}</div>`;
    const input = root.querySelector<HTMLInputElement>("input");
    const ans = root.querySelector<HTMLElement>(".ans");
    root.querySelectorAll<HTMLElement>(".chip").forEach((c) => (c.onclick = () => input && ((input.value = c.textContent ?? ""), input.focus())));
    root.querySelector("form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = input?.value.trim();
      if (!v || !ans) return;
      ans.hidden = false;
      ans.innerHTML = `<span class="mono muted">Response · demo text</span><p>“${esc(v)}” — ${REPLY.join(" ")}</p>`;
      input!.value = "";
    });
    const mb = root.querySelector<HTMLButtonElement>(".mic");
    if (mb) {
      mb.onclick = () => {
        listening = !listening;
        words = 0;
        mb.setAttribute("aria-pressed", String(listening));
        mb.setAttribute("aria-label", listening ? "Stop simulated listening" : "Start simulated listening");
        if (!listening) root.querySelector<HTMLElement>(".tr")!.textContent = "";
      };
    }
    reveal(rt, root);
    clearInterval(phTimer);
    typed = 0;
    phTimer = rt.interval(() => {
      if (!input || host.ownerDocument.activeElement === input || input.value) return;
      const idx = Math.floor(typed / 40) % ph.length;
      const s = ph[idx] ?? "";
      const k = typed % 40;
      input.placeholder = rt.reduced ? s : s.slice(0, Math.min(s.length, k * 2)) + (k < 20 ? "│" : "");
      typed++;
    }, 90);
  }
  build();
  rt.on<PointerEvent>(root, "pointermove", (e) => {
    const b = root.getBoundingClientRect();
    m.x = ((e.clientX - b.left) / b.width - 0.5) * 2;
    m.y = ((e.clientY - b.top) / b.height - 0.5) * 2;
  });

  rt.raf((t, dt) => {
    if (o.variant === "horizon") {
      const sun = root.querySelector<HTMLElement>(".sun");
      if (sun) sun.style.transform = `translate(calc(-50% + ${(m.x * -14).toFixed(1)}px), calc(-50% + ${(Math.sin(t * 0.3) * 6 + m.y * -8).toFixed(1)}px))`;
      root.querySelectorAll<HTMLElement>(".hill").forEach((h) => (h.style.transform = `translate3d(${(m.x * Number(h.dataset.d)).toFixed(1)}px,0,0)`));
    }
    if (o.variant === "murmur") {
      const cv = root.querySelector<HTMLCanvasElement>("canvas.viz");
      if (!cv) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = root.clientWidth;
      const H = root.clientHeight;
      if (cv.width !== Math.round(W * dpr)) {
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(H * dpr);
      }
      const x = cv.getContext("2d")!;
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.clearRect(0, 0, W, H);
      level = lerp(level, listening ? 0.5 + 0.5 * Math.abs(Math.sin(t * 3.1) * Math.sin(t * 1.3 + 1)) : 0.12, 1 - Math.exp(-dt * 6));
      const cx = W / 2;
      const cy = H * 0.52;
      const R = Math.min(W, H) * 0.3;
      for (let k = 0; k < 6; k++) {
        x.beginPath();
        for (let a = 0; a <= 64; a++) {
          const th = (a / 64) * Math.PI * 2;
          const wob = Math.sin(th * (3 + k) + t * (0.6 + k * 0.17)) * level * 16 + Math.sin(th * 2 - t * 0.9) * 5;
          const r = R * (0.5 + k * 0.14) + wob * (1 + k * 0.2);
          const px = cx + Math.cos(th) * r;
          const py = cy + Math.sin(th) * r;
          if (a) x.lineTo(px, py);
          else x.moveTo(px, py);
        }
        x.closePath();
        x.strokeStyle = o.accent;
        x.globalAlpha = 0.65 - k * 0.09;
        x.lineWidth = 1.6;
        x.stroke();
      }
      x.globalAlpha = 1;
      if (listening) {
        wordT += dt;
        if (wordT > 0.45) {
          wordT = 0;
          words = (words + 1) % (WORDS.length + 3);
          const tr = root.querySelector<HTMLElement>(".tr");
          if (tr) tr.textContent = WORDS.slice(0, Math.min(words, WORDS.length)).join(" ");
        }
      }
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
