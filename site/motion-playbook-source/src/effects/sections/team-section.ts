/**
 * Team section for the invented company Fieldnote.
 * Generated portraits (natural skin-tone hues, varied backdrops) in a grid with department filters; hovering or focusing a card slides a short bio up.
 * Last card is a "we're hiring" tile. All people are invented; portraits are drawn procedurally.
 */
import { createRuntime, defaultsOf, type Handle, type ParamDef } from "../_lib/runtime";
import { portrait } from "../_lib/art";
import { applyTone, BASE_CSS, esc, icon, reveal, sectionRoot, TONES, type Tone } from "../_lib/section";

export const params: ParamDef[] = [
  { key: "headline", label: "Headline", type: "text", default: "Eight people, one shared calendar" },
  { key: "columns", label: "Columns", type: "range", min: 2, max: 5, step: 1, default: 4 },
  { key: "hiring", label: "Show hiring tile", type: "bool", default: true },
  { key: "tone", label: "Tone", type: "select", options: TONES, default: "light" },
  { key: "accent", label: "Accent", type: "color", default: "#3d5afe" },
];
export interface Options {
  headline: string;
  columns: number;
  hiring: boolean;
  tone: Tone;
  accent: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `${BASE_CSS}
.pb-tm .w{max-width:1120px;margin:0 auto;padding:clamp(28px,6vw,72px) clamp(16px,4vw,40px)}
.pb-tm h2{font-size:clamp(28px,4.4vw,56px);line-height:1;letter-spacing:-.03em;max-width:13em;margin:.4em 0 1em}
.pb-tm .tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:18px}
.pb-tm .g{display:grid;grid-template-columns:repeat(var(--cols,4),minmax(0,1fr));gap:14px}
@media (max-width:820px){.pb-tm .g{grid-template-columns:repeat(2,minmax(0,1fr))}}
.pb-tm .m{position:relative;border-radius:16px;overflow:hidden;aspect-ratio:4/5;background:var(--card);border:1px solid var(--line);cursor:default}
.pb-tm .m canvas{width:100%;height:100%;object-fit:cover;display:block;transition:transform .6s cubic-bezier(.2,.8,.2,1)}
.pb-tm .m:hover canvas,.pb-tm .m:focus-within canvas{transform:scale(1.05)}
.pb-tm .m .cap{position:absolute;left:0;right:0;bottom:0;padding:14px;background:linear-gradient(transparent,rgba(0,0,0,.72));color:#fff;transform:translateY(calc(100% - 58px));transition:transform .4s cubic-bezier(.2,.8,.2,1)}
.pb-tm .m:hover .cap,.pb-tm .m:focus-within .cap{transform:none}
.pb-tm .m .cap b{display:block;font-size:15px}.pb-tm .m .cap span{font-size:12px;opacity:.85}.pb-tm .m .cap p{font-size:12px;margin-top:.6em;opacity:.9;line-height:1.4}
.pb-tm .m.h{display:grid;place-items:center;text-align:center;padding:18px;background:color-mix(in srgb,var(--ac) 10%,var(--card));border-style:dashed}
`;
const PEOPLE = [
  ["Mira Vance", "Founder & CEO", "Leadership", 22, "Started Fieldnote after running three studios on spreadsheets."],
  ["Tomas Reyes", "Head of Product", "Product", 36, "Keeps the roadmap to one page and the page to one idea."],
  ["Aiko Lindqvist", "Design Lead", "Design", 16, "Draws the interface first with a pencil, then argues with it."],
  ["Jon Okafor", "Staff Engineer", "Engineering", 30, "Owns sync. Has opinions about clocks and time zones."],
  ["Priya Nair", "Engineer", "Engineering", 40, "Makes the slow things fast and the fast things boring."],
  ["Leo Marchetti", "Customer Lead", "Support", 26, "Answers the first reply within the hour, usually with a link."],
  ["Hana Sato", "Brand & Writing", "Design", 12, "Writes the words you read and removes the ones you would not."],
  ["Ben Carter", "Operations", "Leadership", 34, "Runs the calendar, the budget and the Friday cake."],
] as const;

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-section-team", css);
  let o: Options = { ...defaults, ...options };
  const root = sectionRoot(host, "Team", "pb-tm");
  rt.onDestroy(() => root.remove());
  let dept = "All";
  const cache = new Map<number, HTMLCanvasElement>();

  function build() {
    applyTone(root, o.tone, o.accent);
    const depts = ["All", ...new Set(PEOPLE.map((p) => p[2]))];
    const list = PEOPLE.map((p, i) => ({ p, i })).filter(({ p }) => dept === "All" || p[2] === dept);
    root.innerHTML = `<div class="w"><p class="mono muted rv">Team</p><h2 class="serif rv">${esc(o.headline)}</h2><div class="tabs rv" role="group" aria-label="Department">${depts.map((d) => `<button class="chip" type="button" aria-pressed="${d === dept}" data-d="${d}">${d}</button>`).join("")}</div><div class="g" style="--cols:${o.columns}">${list.map(({ p, i }) => `<article class="m rv" tabindex="0" data-i="${i % 4}" aria-label="${esc(p[0])}, ${esc(p[1])}"><div data-p="${i}" style="height:100%"></div><div class="cap"><b>${esc(p[0])}</b><span>${p[1]}</span><p>${p[4]}</p></div></article>`).join("")}${o.hiring && dept === "All" ? `<article class="m h rv"><div><span style="color:var(--ac)">${icon("plus", 28)}</span><h3 class="serif" style="font-size:24px;margin-top:.4em">Your name here</h3><p class="muted" style="font-size:13px;margin:.4em 0 1em">Two open roles, both remote-friendly.</p><a class="btn ghost" href="#jobs">See roles</a></div></article>` : ""}</div></div>`;
    root.querySelectorAll<HTMLElement>("[data-p]").forEach((d) => {
      const i = Number(d.dataset.p);
      let c = cache.get(i);
      if (!c) {
        c = portrait(360, 450, PEOPLE[i][3]);
        cache.set(i, c);
      }
      const cl = c.cloneNode() as HTMLCanvasElement;
      cl.getContext("2d")!.drawImage(c, 0, 0);
      cl.setAttribute("aria-hidden", "true");
      d.replaceWith(cl);
    });
    reveal(rt, root);
    root.querySelectorAll<HTMLElement>("[data-d]").forEach((b) => (b.onclick = () => ((dept = b.dataset.d!), build())));
  }
  build();

  return rt.handle<Options>({
    update(n) {
      o = { ...o, ...n };
      build();
    },
    replay() {
      dept = "All";
      root.scrollTop = 0;
      build();
    },
  });
}
