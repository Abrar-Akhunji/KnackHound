/**
 * How-it-works section for the invented product Fieldnote.
 * A vertical rail of four steps with a progress line, beside a visual panel that changes with the active step.
 * The active step follows your scroll position, a click, the arrow keys, or (when idle) a timer you control.
 */
import { createRuntime, defaultsOf, clamp, type Handle, type ParamDef } from "../_lib/runtime";
import { applyTone, BASE_CSS, esc, reveal, sectionRoot, TONES, type Tone } from "../_lib/section";

export const params: ParamDef[] = [
  { key: "headline", label: "Headline", type: "text", default: "From scribble to shipped in four steps" },
  { key: "interval", label: "Auto-advance (seconds, 0 = off)", type: "range", min: 0, max: 8, step: 1, default: 4 },
  { key: "tone", label: "Tone", type: "select", options: TONES, default: "light" },
  { key: "accent", label: "Accent", type: "color", default: "#3d5afe" },
];
export interface Options {
  headline: string;
  interval: number;
  tone: Tone;
  accent: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `${BASE_CSS}
.pb-hw .w{max-width:1040px;margin:0 auto;padding:clamp(28px,6vw,72px) clamp(16px,4vw,40px)}
.pb-hw h2{font-size:clamp(28px,4.4vw,56px);line-height:1;letter-spacing:-.03em;max-width:13em;margin:.4em 0 1.2em}
.pb-hw .cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:clamp(18px,4vw,56px);align-items:start}
@media (max-width:760px){.pb-hw .cols{grid-template-columns:1fr}}
.pb-hw .rail{position:relative;display:grid;gap:6px;padding-left:34px}
.pb-hw .rail::before,.pb-hw .rail::after{content:"";position:absolute;left:11px;top:14px;bottom:14px;width:2px;background:var(--line)}
.pb-hw .rail::after{background:var(--ac);transform-origin:top;transform:scaleY(var(--fill,0));transition:transform .6s cubic-bezier(.2,.8,.2,1);bottom:14px}
.pb-hw .st{position:relative;text-align:left;border:0;background:none;color:inherit;font:inherit;cursor:pointer;padding:14px 16px;border-radius:14px;transition:background .25s}
.pb-hw .st:hover{background:color-mix(in srgb,var(--fg) 4%,transparent)}
.pb-hw .st .dot{position:absolute;left:-32px;top:16px;width:24px;height:24px;border-radius:50%;background:var(--bg);border:2px solid var(--line);display:grid;place-items:center;font:600 11px/1 "Geist",sans-serif;transition:background .3s,border-color .3s,color .3s}
.pb-hw .st[aria-current="step"] .dot,.pb-hw .st.done .dot{background:var(--ac);border-color:var(--ac);color:var(--on-ac)}
.pb-hw .st h3{font-size:clamp(17px,2vw,22px);letter-spacing:-.015em;font-weight:600}
.pb-hw .st p{font-size:14px;color:var(--muted);max-height:0;overflow:hidden;opacity:0;transition:max-height .45s,opacity .45s,margin .45s}
.pb-hw .st[aria-current="step"] p{max-height:7em;opacity:1;margin-top:.5em}
.pb-hw .vis{position:sticky;top:20px;aspect-ratio:1.1;border-radius:20px;padding:clamp(14px,3vw,28px);display:grid;align-content:center;gap:10px;overflow:hidden}
.pb-hw .vis>*{animation:pb-hw-in .5s both}
.pb-hw .vis>*:nth-child(2){animation-delay:.08s}.pb-hw .vis>*:nth-child(3){animation-delay:.16s}.pb-hw .vis>*:nth-child(4){animation-delay:.24s}
@keyframes pb-hw-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.pb-hw .vis>*{animation:none}}
.pb-hw .row{border:1px solid var(--line);border-radius:12px;padding:12px 14px;background:var(--bg);font-size:13px;display:flex;gap:10px;align-items:center;justify-content:space-between}
.pb-hw .caret::after{content:"";display:inline-block;width:1px;height:1em;background:var(--fg);margin-left:2px;vertical-align:-2px;animation:pb-hw-b 1s steps(1) infinite}
@keyframes pb-hw-b{50%{opacity:0}}
.pb-hw .av i{display:inline-block;width:28px;height:28px;border-radius:50%;margin-right:-8px;border:2px solid var(--bg);background:hsl(var(--h) 60% 62%)}
.pb-hw .bars{display:flex;align-items:flex-end;gap:8px;height:110px}.pb-hw .bars i{flex:1;background:var(--ac);border-radius:6px 6px 0 0;height:var(--h)}
`;
const STEPS = [
  ["Capture", "Drop a thought, a link or a forwarded email into one inbox from anywhere. It is sorted later, not now."],
  ["Organise", "Drag items into this week. Each gets an owner and a date, and notes stay attached to the task."],
  ["Share", "Invite the people involved with a link. They see only the pages you pick, and can comment on a line."],
  ["Review", "On Friday the week is summarised from what moved, so the review takes five minutes instead of fifty."],
] as const;

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-section-how-it-works", css);
  let o: Options = { ...defaults, ...options };
  const root = sectionRoot(host, "How it works", "pb-hw");
  rt.onDestroy(() => root.remove());
  let cur = 0;
  let idleUntil = 0;
  let acc = 0;

  const vis = (i: number) =>
    [
      `<div class="row"><span class="caret">Call the printer about Friday's flyers</span><span class="mono muted">Enter</span></div><div class="row muted">Link: pricing-page-draft</div><div class="row muted">Fwd: Supplier invoice, March</div>`,
      `<div class="row"><span>Flyers</span><span class="mono muted">Mia · Wed</span></div><div class="row"><span>Pricing page copy</span><span class="mono muted">Jo · Thu</span></div><div class="row"><span>Supplier invoice</span><span class="mono muted">You · Fri</span></div>`,
      `<div class="row"><span>Invite by link</span><span class="av">${[200, 20, 140].map((h) => `<i style="--h:${h}"></i>`).join("")}</span></div><div class="row"><span>Comment on line 3</span><span class="mono muted">New</span></div>`,
      `<div class="bars" aria-hidden="true">${[45, 70, 55, 85, 65].map((h) => `<i style="--h:${h}%"></i>`).join("")}</div><div class="row"><span>12 done · 2 slipped</span><span class="mono muted">Friday summary</span></div>`,
    ][i];

  function paint() {
    root.style.setProperty("--fill", String(cur / (STEPS.length - 1)));
    root.querySelectorAll<HTMLElement>(".st").forEach((b, i) => {
      if (i === cur) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
      b.classList.toggle("done", i < cur);
    });
    const v = root.querySelector<HTMLElement>(".vis");
    if (v) v.innerHTML = vis(cur);
  }
  function go(i: number, user = true) {
    cur = clamp(i, 0, STEPS.length - 1);
    if (user) idleUntil = performance.now() + 5000;
    acc = 0;
    paint();
  }
  function build() {
    applyTone(root, o.tone, o.accent);
    root.innerHTML = `<div class="w"><p class="mono muted rv">How it works</p><h2 class="serif rv">${esc(o.headline)}</h2><div class="cols"><div class="rail rv" role="list">${STEPS.map((s, i) => `<button class="st" type="button" role="listitem" data-s="${i}"><span class="dot">${i + 1}</span><h3>${s[0]}</h3><p>${s[1]}</p></button>`).join("")}</div><div class="card vis rv" data-i="2" aria-live="polite"></div></div></div>`;
    reveal(rt, root);
    root.querySelectorAll<HTMLElement>(".st").forEach((b) => {
      b.onclick = () => go(Number(b.dataset.s));
      b.onkeydown = (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowRight") {
          e.preventDefault();
          go(cur + 1);
          root.querySelectorAll<HTMLElement>(".st")[cur].focus();
        } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
          e.preventDefault();
          go(cur - 1);
          root.querySelectorAll<HTMLElement>(".st")[cur].focus();
        }
      };
    });
    paint();
  }
  build();
  // the step that is nearest the middle of the viewport wins while the user scrolls
  rt.on(root, "scroll", () => {
    const sts = [...root.querySelectorAll<HTMLElement>(".st")];
    if (!sts.length || root.scrollHeight <= root.clientHeight + 4) return;
    const mid = root.getBoundingClientRect().top + root.clientHeight * 0.45;
    let best = 0;
    let bd = 1e9;
    sts.forEach((s, i) => {
      const r = s.getBoundingClientRect();
      const d = Math.abs(r.top + r.height / 2 - mid);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    if (best !== cur) go(best);
  }, { passive: true });
  rt.interval(() => {
    if (!o.interval || rt.reduced || performance.now() < idleUntil) return;
    acc += 0.25;
    if (acc >= o.interval) go((cur + 1) % STEPS.length, false);
  }, 250);

  return rt.handle<Options>({
    update(n) {
      o = { ...o, ...n };
      build();
    },
    replay() {
      cur = 0;
      acc = 0;
      root.scrollTop = 0;
      build();
    },
  });
}
