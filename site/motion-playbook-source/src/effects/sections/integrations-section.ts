/**
 * Integrations section (variants: grid, orbit) for the invented product Fieldnote.
 *  grid  - searchable, filterable app tiles; picking one opens a detail card with a working Connect toggle
 *  orbit - the product at the centre, three rings of app tiles turning in opposite directions (pauses on hover)
 * Tiles use generated glyph squares, not real brand logos. App names are invented.
 */
import { createRuntime, defaultsOf, type Handle, type ParamDef } from "../_lib/runtime";
import { applyTone, BASE_CSS, esc, icon, reveal, sectionRoot, TONES, type Tone } from "../_lib/section";

export const params: ParamDef[] = [
  { key: "variant", label: "Variant", type: "select", options: ["grid", "orbit"], default: "grid" },
  { key: "headline", label: "Headline", type: "text", default: "Plays well with the tools you already use" },
  { key: "brand", label: "Brand name", type: "text", default: "Fieldnote" },
  { key: "speed", label: "Orbit seconds per turn", type: "range", min: 12, max: 90, step: 2, default: 40 },
  { key: "tone", label: "Tone", type: "select", options: TONES, default: "light" },
  { key: "accent", label: "Accent", type: "color", default: "#3d5afe" },
];
export interface Options {
  variant: "grid" | "orbit";
  headline: string;
  brand: string;
  speed: number;
  tone: Tone;
  accent: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `${BASE_CSS}
.pb-is .w{max-width:1040px;margin:0 auto;padding:clamp(28px,6vw,72px) clamp(16px,4vw,40px)}
.pb-is h2{font-size:clamp(28px,4.4vw,56px);line-height:1;letter-spacing:-.03em;text-align:center;max-width:14em;margin:.4em auto 0}
.pb-is .bar{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:1.6em 0 1.2em}
.pb-is .bar input{max-width:240px;border-radius:999px;padding:.6em 1em}
.pb-is .tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.pb-is .tile{display:flex;align-items:center;gap:10px;padding:12px;text-align:left;cursor:pointer;font:inherit;color:inherit;transition:transform .25s,border-color .25s;min-width:0}
.pb-is .tile:hover,.pb-is .tile[aria-pressed="true"]{transform:translateY(-3px);border-color:var(--ac)}
.pb-is .tile b{display:block;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pb-is .tile span.k{font-size:11px;color:var(--muted)}
.pb-is .gl{flex:none;width:36px;height:36px;border-radius:10px;display:grid;place-items:center;background:hsl(var(--h) 62% 56%);color:#fff;font:700 14px/1 "Geist",sans-serif;position:relative;overflow:hidden}
.pb-is .gl::after{content:"";position:absolute;width:60%;height:60%;border-radius:50%;right:-18%;bottom:-18%;background:rgba(255,255,255,.22)}
.pb-is .det{display:grid;grid-template-columns:auto 1fr auto;gap:16px;align-items:center;padding:18px 20px;margin-top:14px}
@media (max-width:620px){.pb-is .det{grid-template-columns:auto 1fr}.pb-is .det .btn{grid-column:1/-1}}
.pb-is .det .gl{width:48px;height:48px;font-size:18px}
.pb-is .btn.on{background:transparent;color:var(--fg);box-shadow:inset 0 0 0 1.5px var(--ac)}
.pb-is .orb{position:relative;margin:1em auto 0;width:min(100%,560px);aspect-ratio:1}
.pb-is .ring{position:absolute;border:1px dashed var(--line);border-radius:50%;animation:pb-is-spin var(--sp) linear infinite}
.pb-is .orb:hover .ring,.pb-is .orb:focus-within .ring,.pb-is .orb:hover .ring .gl{animation-play-state:paused}
.pb-is .ring .gl{position:absolute;width:44px;height:44px;margin:-22px;animation:pb-is-spin var(--sp) linear infinite reverse;animation-direction:reverse;border:0;cursor:pointer;font-size:16px;box-shadow:0 8px 18px rgba(20,20,40,.2)}
.pb-is .ring:nth-child(2){animation-direction:reverse}.pb-is .ring:nth-child(2) .gl{animation-direction:normal}
.pb-is .hub{position:absolute;inset:38%;border-radius:50%;background:var(--fg);color:var(--bg);display:grid;place-items:center;font:600 clamp(11px,2vw,16px)/1 "Geist",sans-serif;box-shadow:0 0 0 10px color-mix(in srgb,var(--ac) 18%,transparent)}
@keyframes pb-is-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.pb-is .ring,.pb-is .ring .gl{animation:none}}
.pb-is .cap{text-align:center;min-height:2.6em;margin-top:1em;font-size:14px}
`;
const APPS = [
  ["Calendar Loop", "Calendar", 210, "Shows due dates on your calendar and keeps both in step."],
  ["Chatterbox", "Chat", 150, "Posts a short summary to a channel when a task moves."],
  ["Driftfile", "Storage", 30, "Attaches files from your drive without copying them."],
  ["Plotline", "Analytics", 280, "Sends weekly throughput numbers to a dashboard."],
  ["Mailbird Pro", "Email", 340, "Turns a forwarded email into a task with the thread attached."],
  ["Gitwell", "Developer", 100, "Links branches and reviews to the task they belong to."],
  ["Ledgerly", "Finance", 60, "Adds invoice due dates to the right project automatically."],
  ["Pingpad", "Chat", 190, "Mentions you where you already are, once, not three times."],
  ["Sheetwork", "Storage", 250, "Two-way sync of a table to a board."],
  ["Beaconly", "Analytics", 15, "Alerts when a metric crosses a line you set."],
  ["Inkwell", "Email", 310, "Drafts replies from notes, you press send."],
  ["Stackyard", "Developer", 130, "Posts deploy results back to the release note."],
] as const;
const CATS = ["All", "Calendar", "Chat", "Storage", "Analytics", "Email", "Developer", "Finance"];
const initials = (n: string) => n.split(" ").map((w) => w[0]).join("").slice(0, 2);

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-section-integrations", css);
  let o: Options = { ...defaults, ...options };
  const root = sectionRoot(host, "Integrations", "pb-is");
  rt.onDestroy(() => root.remove());
  let cat = "All";
  let q = "";
  let sel = 0;
  const on = new Set<number>([1]);

  function gridHTML() {
    const list = APPS.map((a, i) => ({ a, i })).filter(({ a }) => (cat === "All" || a[1] === cat) && a[0].toLowerCase().includes(q.toLowerCase()));
    const cur = APPS[sel];
    return `<div class="bar rv"><div role="group" aria-label="Category" style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center">${CATS.map((c) => `<button class="chip" type="button" aria-pressed="${c === cat}" data-c="${c}">${c}</button>`).join("")}</div><input type="search" placeholder="Search apps" aria-label="Search apps" value="${esc(q)}"></div><div class="tiles">${list.map(({ a, i }) => `<button class="card tile rv" type="button" aria-pressed="${i === sel}" data-a="${i}"><span class="gl" style="--h:${a[2]}">${initials(a[0])}</span><span style="min-width:0"><b>${a[0]}</b><span class="k">${a[1]}${on.has(i) ? " · connected" : ""}</span></span></button>`).join("") || `<p class="muted" style="grid-column:1/-1;text-align:center;padding:24px">No apps match "${esc(q)}".</p>`}</div><div class="card det rv"><span class="gl" style="--h:${cur[2]}">${initials(cur[0])}</span><div><b>${cur[0]}</b><p class="muted" style="font-size:14px;margin-top:.2em">${cur[3]}</p></div><button class="btn ${on.has(sel) ? "on" : "acc"}" type="button" data-conn aria-pressed="${on.has(sel)}">${on.has(sel) ? `${icon("check", 14)} Connected` : "Connect (demo)"}</button></div>`;
  }
  function orbitHTML() {
    const ring = (idxs: number[], r: number) => `<div class="ring" style="inset:${r}%;--sp:${o.speed}s">${idxs.map((ai, k) => {
      const ang = (k / idxs.length) * Math.PI * 2 - Math.PI / 2;
      return `<button class="gl" type="button" aria-label="${APPS[ai][0]}" data-o="${ai}" style="--h:${APPS[ai][2]};left:${(50 + 50 * Math.cos(ang)).toFixed(2)}%;top:${(50 + 50 * Math.sin(ang)).toFixed(2)}%">${initials(APPS[ai][0])}</button>`;
    }).join("")}</div>`;
    return `<div class="orb rv">${ring([0, 1, 2, 3, 4], 2)}${ring([5, 6, 7, 8], 20)}<div class="hub">${esc(o.brand)}</div></div><p class="cap muted" aria-live="polite">Hover a tile to pause the rings, click one to read about it.</p>`;
  }
  function build() {
    applyTone(root, o.tone, o.accent);
    root.innerHTML = `<div class="w"><p class="mono muted rv" style="text-align:center">Integrations</p><h2 class="serif rv">${esc(o.headline)}</h2>${o.variant === "grid" ? gridHTML() : orbitHTML()}</div>`;
    reveal(rt, root);
    root.querySelectorAll<HTMLElement>("[data-c]").forEach((b) => (b.onclick = () => ((cat = b.dataset.c!), build())));
    root.querySelectorAll<HTMLElement>("[data-a]").forEach((b) => (b.onclick = () => ((sel = Number(b.dataset.a)), build())));
    const inp = root.querySelector<HTMLInputElement>('input[type="search"]');
    if (inp)
      inp.oninput = () => {
        q = inp.value;
        const pos = inp.selectionStart ?? q.length;
        build();
        const n = root.querySelector<HTMLInputElement>('input[type="search"]')!;
        n.focus();
        n.setSelectionRange(pos, pos);
      };
    const cn = root.querySelector<HTMLElement>("[data-conn]");
    if (cn)
      cn.onclick = () => {
        if (on.has(sel)) on.delete(sel);
        else on.add(sel);
        build();
        root.querySelector<HTMLElement>("[data-conn]")?.focus();
      };
    root.querySelectorAll<HTMLElement>("[data-o]").forEach((b) => {
      b.onclick = () => {
        const a = APPS[Number(b.dataset.o)];
        const cap = root.querySelector(".cap");
        if (cap) cap.textContent = `${a[0]} (${a[1]}): ${a[3]}`;
      };
    });
  }
  build();

  return rt.handle<Options>({
    update(n) {
      o = { ...o, ...n };
      build();
    },
    replay() {
      cat = "All";
      q = "";
      sel = 0;
      root.scrollTop = 0;
      build();
    },
  });
}
