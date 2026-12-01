/**
 * FAQ section for the invented product Fieldnote.
 * An accessible accordion with category chips, live search that highlights matches, expand-all, and a smooth
 * row-height animation (grid-template-rows 0fr to 1fr). Uses real buttons with aria-expanded and aria-controls.
 */
import { createRuntime, defaultsOf, type Handle, type ParamDef } from "../_lib/runtime";
import { applyTone, BASE_CSS, esc, icon, reveal, sectionRoot, TONES, type Tone } from "../_lib/section";

export const params: ParamDef[] = [
  { key: "headline", label: "Headline", type: "text", default: "Questions, answered" },
  { key: "single", label: "One open at a time", type: "bool", default: true },
  { key: "search", label: "Show search", type: "bool", default: true },
  { key: "tone", label: "Tone", type: "select", options: TONES, default: "light" },
  { key: "accent", label: "Accent", type: "color", default: "#3d5afe" },
];
export interface Options {
  headline: string;
  single: boolean;
  search: boolean;
  tone: Tone;
  accent: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `${BASE_CSS}
.pb-fq .w{max-width:820px;margin:0 auto;padding:clamp(28px,6vw,72px) clamp(16px,4vw,40px)}
.pb-fq h2{font-size:clamp(28px,4.4vw,56px);line-height:1;letter-spacing:-.03em;margin:.4em 0 .8em}
.pb-fq .tools{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px;align-items:center}
.pb-fq .tools input{max-width:260px;border-radius:999px;padding:.6em 1em}
.pb-fq .tools .sp{margin-left:auto}
.pb-fq .q{border-top:1px solid var(--line)}.pb-fq .q:last-child{border-bottom:1px solid var(--line)}
.pb-fq .q>h3{font-size:inherit}
.pb-fq .q button{display:flex;width:100%;justify-content:space-between;align-items:center;gap:16px;text-align:left;background:none;border:0;color:inherit;padding:clamp(14px,2.2vw,22px) 0;cursor:pointer;font:500 clamp(16px,2vw,20px)/1.25 "Geist",sans-serif;letter-spacing:-.01em}
.pb-fq .q button .pl{flex:none;width:30px;height:30px;border-radius:50%;border:1px solid var(--line);display:grid;place-items:center;transition:transform .3s,background .3s,color .3s}
.pb-fq .q button[aria-expanded="true"] .pl{transform:rotate(45deg);background:var(--ac);color:var(--on-ac);border-color:var(--ac)}
.pb-fq .a{display:grid;grid-template-rows:0fr;transition:grid-template-rows .4s cubic-bezier(.2,.8,.2,1)}
.pb-fq .a>div{overflow:hidden}.pb-fq .a p{padding:0 46px clamp(14px,2.2vw,22px) 0;color:var(--muted);font-size:15px;max-width:44em}
.pb-fq .a.open{grid-template-rows:1fr}
.pb-fq mark{background:color-mix(in srgb,var(--ac) 25%,transparent);color:inherit;border-radius:3px;padding:0 .1em}
.pb-fq .none{padding:28px 0;text-align:center}
@media (prefers-reduced-motion:reduce){.pb-fq .a{transition:none}}
`;
const QA = [
  ["Getting started", "How long does setup take?", "Most teams are planning their first week within ten minutes. Create a workspace, invite people with a link and drag in whatever you already have."],
  ["Getting started", "Can I import from a spreadsheet?", "Yes. Paste rows or upload a CSV and each row becomes a task. Column headers map to owner, date and notes."],
  ["Plans", "Is there a free plan?", "There is a free plan for up to three people with unlimited notes and a thirty-day history. Paid plans add history, guests and summaries."],
  ["Plans", "What happens if we outgrow a plan?", "Nothing breaks. You will see a gentle note and can upgrade in one click; your data and links stay the same."],
  ["Privacy", "Who can see our notes?", "Only people you invite. Shared pages are private links that you can revoke at any time, and we never use your notes to train models."],
  ["Privacy", "Can we export everything?", "Yes. Export a workspace as Markdown and CSV from settings at any time, on any plan."],
  ["Support", "How do I reach a human?", "Use the chat bubble or email the support address. Replies usually arrive within an hour on weekdays."],
] as const;

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-section-faq", css);
  let o: Options = { ...defaults, ...options };
  const root = sectionRoot(host, "FAQ", "pb-fq");
  rt.onDestroy(() => root.remove());
  let cat = "All";
  let q = "";
  const open = new Set<number>([0]);

  const hl = (s: string) => {
    const e = esc(s);
    if (!q.trim()) return e;
    const re = new RegExp(`(${q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig");
    return e.replace(re, "<mark>$1</mark>");
  };
  function build(refocus = false, caret = 0) {
    applyTone(root, o.tone, o.accent);
    const cats = ["All", ...new Set(QA.map((x) => x[0]))];
    const list = QA.map((x, i) => ({ x, i })).filter(({ x }) => (cat === "All" || x[0] === cat) && (!q.trim() || (x[1] + " " + x[2]).toLowerCase().includes(q.trim().toLowerCase())));
    root.innerHTML = `<div class="w"><p class="mono muted rv">FAQ</p><h2 class="serif rv">${esc(o.headline)}</h2><div class="tools rv"><div role="group" aria-label="Category" style="display:flex;gap:6px;flex-wrap:wrap">${cats.map((c) => `<button class="chip" type="button" aria-pressed="${c === cat}" data-c="${c}">${c}</button>`).join("")}</div>${o.search ? `<input type="search" placeholder="Search questions" aria-label="Search questions" value="${esc(q)}">` : ""}<button class="chip sp" type="button" data-all>${list.every(({ i }) => open.has(i)) && list.length ? "Collapse all" : "Expand all"}</button></div><div class="rv" data-i="1" role="list">${list.map(({ x, i }) => `<div class="q" role="listitem"><h3><button type="button" id="q${i}" aria-expanded="${open.has(i)}" aria-controls="a${i}" data-q="${i}"><span>${hl(x[1])}</span><span class="pl">${icon("plus", 16)}</span></button></h3><div class="a ${open.has(i) ? "open" : ""}" id="a${i}" role="region" aria-labelledby="q${i}"><div><p>${hl(x[2])}</p></div></div></div>`).join("") || `<p class="muted none">Nothing matches "${esc(q)}". Try fewer words.</p>`}</div></div>`;
    reveal(rt, root);
    root.querySelectorAll<HTMLElement>("[data-c]").forEach((b) => (b.onclick = () => ((cat = b.dataset.c!), build())));
    root.querySelectorAll<HTMLElement>("[data-q]").forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.q);
        const was = open.has(i);
        if (o.single) open.clear();
        if (was) open.delete(i);
        else open.add(i);
        root.querySelectorAll<HTMLElement>("[data-q]").forEach((x) => {
          const k = Number(x.dataset.q);
          x.setAttribute("aria-expanded", String(open.has(k)));
          root.querySelector(`#a${k}`)!.classList.toggle("open", open.has(k));
        });
      };
    });
    root.querySelector<HTMLElement>("[data-all]")!.onclick = () => {
      const all = list.every(({ i }) => open.has(i));
      list.forEach(({ i }) => (all ? open.delete(i) : open.add(i)));
      build();
    };
    const inp = root.querySelector<HTMLInputElement>('input[type="search"]');
    if (inp) {
      inp.oninput = () => {
        q = inp.value;
        build(true, inp.selectionStart ?? q.length);
      };
      if (refocus) {
        inp.focus();
        inp.setSelectionRange(caret, caret);
      }
    }
  }
  build();

  return rt.handle<Options>({
    update(n) {
      o = { ...o, ...n };
      if (o.single && open.size > 1) {
        const first = [...open][0];
        open.clear();
        open.add(first);
      }
      build();
    },
    replay() {
      cat = "All";
      q = "";
      open.clear();
      open.add(0);
      root.scrollTop = 0;
      build();
    },
  });
}
