/**
 * Blog section for the invented product Fieldnote.
 * A featured story, category chips, live search, and a post grid with a Load more button that appends more cards.
 * Posts are invented; covers are generated pictures. Nothing is fetched.
 */
import { createRuntime, defaultsOf, type Handle, type ParamDef } from "../_lib/runtime";
import { applyTone, BASE_CSS, esc, fillPics, icon, reveal, sectionRoot, TONES, type Tone } from "../_lib/section";

export const params: ParamDef[] = [
  { key: "headline", label: "Headline", type: "text", default: "Notes from the team" },
  { key: "perPage", label: "Posts per page", type: "range", min: 3, max: 9, step: 3, default: 3 },
  { key: "featured", label: "Show featured story", type: "bool", default: true },
  { key: "tone", label: "Tone", type: "select", options: TONES, default: "light" },
  { key: "accent", label: "Accent", type: "color", default: "#3d5afe" },
];
export interface Options {
  headline: string;
  perPage: number;
  featured: boolean;
  tone: Tone;
  accent: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `${BASE_CSS}
.pb-bg .w{max-width:1120px;margin:0 auto;padding:clamp(28px,6vw,72px) clamp(16px,4vw,40px)}
.pb-bg .top{display:flex;flex-wrap:wrap;gap:16px;align-items:end;justify-content:space-between;margin-bottom:22px}
.pb-bg h2{font-size:clamp(28px,4.4vw,56px);line-height:1;letter-spacing:-.03em;margin-top:.4em}
.pb-bg .tools{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.pb-bg .tools input{width:200px;border-radius:999px;padding:.6em 1em}
.pb-bg .feat{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:clamp(14px,3vw,36px);align-items:center;padding:14px;margin-bottom:18px;text-decoration:none;color:inherit}
@media (max-width:760px){.pb-bg .feat{grid-template-columns:1fr}}
.pb-bg .feat canvas{width:100%;aspect-ratio:16/10;border-radius:12px;display:block}
.pb-bg .feat h3{font-size:clamp(22px,3vw,36px);line-height:1.05;letter-spacing:-.02em}
.pb-bg .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
@media (max-width:820px){.pb-bg .grid{grid-template-columns:1fr}}
.pb-bg .post{overflow:hidden;display:flex;flex-direction:column;transition:transform .3s,border-color .3s;text-decoration:none;color:inherit;animation:pb-bg-in .5s both}
.pb-bg .post:hover,.pb-bg .post:focus-visible{transform:translateY(-4px);border-color:var(--ac)}
.pb-bg .post canvas{width:100%;aspect-ratio:16/10;display:block;transition:transform .6s}.pb-bg .post:hover canvas{transform:scale(1.04)}
.pb-bg .post .pc{overflow:hidden}.pb-bg .post .bd{padding:16px;display:flex;flex-direction:column;gap:.5em;flex:1}
.pb-bg .post h3{font-size:17px;line-height:1.25;font-weight:600}
.pb-bg .meta{display:flex;justify-content:space-between;margin-top:auto;padding-top:.6em;font-size:12px;color:var(--muted)}
@keyframes pb-bg-in{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.pb-bg .post{animation:none}}
.pb-bg .more{display:flex;justify-content:center;margin-top:22px}
`;
const CATS = ["All", "Notes", "Guides", "Product"];
const POSTS = [
  ["Notes", "How a four-person team cut its meetings in half", "Mira Vance", "Mar 4", 6, 601],
  ["Guides", "A one-page template for decisions that stick", "Tomas Reyes", "Mar 1", 4, 602],
  ["Product", "What changed in the March release", "Aiko Lindqvist", "Feb 26", 3, 603],
  ["Notes", "Why we stopped writing long status updates", "Hana Sato", "Feb 20", 5, 604],
  ["Guides", "Running a handover without a meeting", "Ben Carter", "Feb 14", 7, 605],
  ["Product", "Time zones, finally: due dates in local time", "Jon Okafor", "Feb 9", 4, 606],
  ["Notes", "What a quiet Friday looks like", "Leo Marchetti", "Feb 2", 3, 607],
  ["Guides", "Writing a task someone else can finish", "Priya Nair", "Jan 28", 5, 608],
  ["Product", "Behind the new weekly summary", "Aiko Lindqvist", "Jan 20", 6, 609],
  ["Notes", "Small teams and the cost of one more tool", "Mira Vance", "Jan 12", 8, 610],
  ["Guides", "Checklists that people actually tick", "Ben Carter", "Jan 5", 4, 611],
  ["Product", "Sync, explained for non-engineers", "Jon Okafor", "Dec 18", 6, 612],
] as const;

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-section-blog", css);
  let o: Options = { ...defaults, ...options };
  const root = sectionRoot(host, "Blog", "pb-bg");
  rt.onDestroy(() => root.remove());
  let cat = "All";
  let q = "";
  let shown = o.perPage;

  function build(focusSearch = false, caret = 0) {
    applyTone(root, o.tone, o.accent);
    const list = POSTS.slice(1).filter((p) => (cat === "All" || p[0] === cat) && p[1].toLowerCase().includes(q.toLowerCase()));
    const f = POSTS[0];
    const vis = list.slice(0, shown);
    root.innerHTML = `<div class="w"><div class="top rv"><div><p class="mono muted">Blog</p><h2 class="serif">${esc(o.headline)}</h2></div><div class="tools"><div role="group" aria-label="Category" style="display:flex;gap:6px;flex-wrap:wrap">${CATS.map((c) => `<button class="chip" type="button" aria-pressed="${c === cat}" data-c="${c}">${c}</button>`).join("")}</div><input type="search" placeholder="Search posts" aria-label="Search posts" value="${esc(q)}"></div></div>${o.featured && cat === "All" && !q ? `<a class="card feat rv" href="#featured"><canvas data-pic="${f[5]}:800:500"></canvas><div><span class="chip">Featured · ${f[4]} min read</span><h3 class="serif" style="margin-top:.7em">${f[1]}</h3><p class="muted" style="margin-top:.8em;font-size:14px">Six small changes, one shared page and a much shorter Monday. What we measured, and what we would skip.</p><p class="mono muted" style="margin-top:1.2em">${f[2]} · ${f[3]}</p></div></a>` : ""}<div class="grid">${vis.map((p, i) => `<a class="card post" href="#post" style="animation-delay:${(i % 3) * 70}ms"><div class="pc"><canvas data-pic="${p[5]}:480:300"></canvas></div><div class="bd"><span class="mono muted">${p[0]}</span><h3>${p[1]}</h3><div class="meta"><span>${p[2]}</span><span>${p[4]} min</span></div></div></a>`).join("")}</div>${list.length === 0 ? `<p class="muted" style="text-align:center;padding:30px">No posts match that search.</p>` : ""}${list.length > shown ? `<div class="more"><button class="btn ghost" type="button" data-more>Load more ${icon("plus", 14)}</button></div>` : ""}</div>`;
    fillPics(root);
    reveal(rt, root);
    root.querySelectorAll<HTMLElement>("[data-c]").forEach((b) => (b.onclick = () => ((cat = b.dataset.c!), (shown = o.perPage), build())));
    const inp = root.querySelector<HTMLInputElement>('input[type="search"]')!;
    inp.oninput = () => {
      q = inp.value;
      shown = o.perPage;
      build(true, inp.selectionStart ?? q.length);
    };
    if (focusSearch) {
      inp.focus();
      inp.setSelectionRange(caret, caret);
    }
    const m = root.querySelector<HTMLElement>("[data-more]");
    if (m)
      m.onclick = () => {
        shown += o.perPage;
        build();
      };
  }
  build();

  return rt.handle<Options>({
    update(n) {
      const pp = o.perPage;
      o = { ...o, ...n };
      if (o.perPage !== pp) shown = o.perPage;
      build();
    },
    replay() {
      cat = "All";
      q = "";
      shown = o.perPage;
      root.scrollTop = 0;
      build();
    },
  });
}
