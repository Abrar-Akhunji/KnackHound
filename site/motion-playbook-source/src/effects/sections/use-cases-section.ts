/**
 * Use-cases section (variants: tabs, cases) for the invented product Fieldnote.
 *  tabs  - persona tabs (Founders, Designers, Operations, Support) with a panel of benefits, a metric and a picture
 *  cases - case-study cards with a big metric, industry filter and a quote that reveals on hover or focus
 * All people, companies and numbers are invented demo content.
 */
import { createRuntime, defaultsOf, type Handle, type ParamDef } from "../_lib/runtime";
import { applyTone, BASE_CSS, esc, fillPics, icon, reveal, sectionRoot, TONES, type Tone } from "../_lib/section";

export const params: ParamDef[] = [
  { key: "variant", label: "Variant", type: "select", options: ["tabs", "cases"], default: "tabs" },
  { key: "headline", label: "Headline", type: "text", default: "Built for how small teams really work" },
  { key: "tone", label: "Tone", type: "select", options: TONES, default: "light" },
  { key: "accent", label: "Accent", type: "color", default: "#3d5afe" },
];
export interface Options {
  variant: "tabs" | "cases";
  headline: string;
  tone: Tone;
  accent: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `${BASE_CSS}
.pb-uc .w{max-width:1080px;margin:0 auto;padding:clamp(28px,6vw,72px) clamp(16px,4vw,40px)}
.pb-uc h2{font-size:clamp(28px,4.4vw,56px);line-height:1;letter-spacing:-.03em;max-width:13em;margin:.4em 0 1.2em}
.pb-uc .tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:18px}
.pb-uc .panel{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:clamp(16px,3vw,40px);padding:clamp(16px,3vw,32px);align-items:center}
@media (max-width:760px){.pb-uc .panel{grid-template-columns:1fr}}
.pb-uc .panel h3{font-size:clamp(22px,3vw,34px);letter-spacing:-.02em;line-height:1.05}
.pb-uc .panel li{display:flex;gap:10px;align-items:flex-start;margin-top:.8em;font-size:14px}.pb-uc .panel li span{color:var(--ac);flex:none;margin-top:2px}
.pb-uc .met{display:flex;gap:22px;margin-top:1.6em;padding-top:1.2em;border-top:1px solid var(--line)}.pb-uc .met b{display:block;font-size:clamp(26px,3.4vw,40px);letter-spacing:-.03em;line-height:1}
.pb-uc .panel canvas{width:100%;aspect-ratio:4/3;border-radius:14px;display:block}
.pb-uc .cs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
@media (max-width:820px){.pb-uc .cs{grid-template-columns:1fr}}
.pb-uc .cc{padding:20px;display:flex;flex-direction:column;min-height:260px;position:relative;overflow:hidden;transition:transform .3s,border-color .3s}
.pb-uc .cc:hover,.pb-uc .cc:focus-within{transform:translateY(-4px);border-color:var(--ac)}
.pb-uc .cc .big{font-size:clamp(40px,5vw,64px);line-height:.9;letter-spacing:-.04em;margin:auto 0 .1em;color:var(--ac)}
.pb-uc .cc q{display:block;font-size:13px;color:var(--muted);quotes:none;max-height:0;opacity:0;overflow:hidden;transition:max-height .45s,opacity .45s,margin .45s}
.pb-uc .cc:hover q,.pb-uc .cc:focus-within q,.pb-uc .cc.q q{max-height:8em;opacity:1;margin-top:.8em}
.pb-uc .cc a{margin-top:1em;font-size:13px;display:inline-flex;gap:.4em;align-items:center}
`;
const PERSONAS = [
  ["Founders", "See the whole company on one page.", ["A single weekly plan everyone can read in two minutes.", "Decisions logged where the work lives, not in chat.", "Investor update drafted from what shipped."], [["3h", "saved on Mondays"], ["92%", "of tasks have an owner"]], 501],
  ["Designers", "Keep feedback attached to the frame.", ["Comments pinned to the exact element they are about.", "Versions and decisions side by side.", "Hand-off notes that engineers actually open."], [["2x", "faster sign-off"], ["0", "lost screenshots"]], 502],
  ["Operations", "Turn repeat work into a checklist.", ["Recurring tasks with the last run's notes beside them.", "An audit trail without a spreadsheet.", "Handover pages for time off."], [["40%", "fewer missed steps"], ["5 min", "to onboard a temp"]], 503],
  ["Support", "Close the loop with the people who build.", ["Customer reports linked to the fix that resolved them.", "Weekly themes summarised for the product team.", "Macros that stay in step with the docs."], [["-28%", "repeat tickets"], ["1 day", "to first answer"]], 504],
] as const;
const CASES = [
  ["Retail", "Harbour & Pine", "-35%", "meeting time in the first month", "We replaced the Monday stand-up with one shared page. Nobody missed the meeting.", 511],
  ["Studio", "Mono Mono Design", "2x", "faster client sign-off", "Comments live on the frame. Clients stopped sending us screenshots.", 512],
  ["Health", "Lumen Clinic", "12 h", "saved a week on handovers", "Handover notes used to be a chat thread. Now they are a page with an owner.", 513],
  ["Retail", "Corner Bakehouse", "0", "missed opening checklists", "Every shop opens from the same list and the manager sees it in one view.", 514],
  ["Studio", "Paper Plane Films", "6 days", "off the average edit cycle", "We track every cut as a task with its notes. The review round is half as long.", 515],
  ["Health", "North Bay Physio", "+22%", "more bookings answered same day", "Reception and clinicians finally see the same list.", 516],
] as const;

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-section-use-cases", css);
  let o: Options = { ...defaults, ...options };
  if (options.variant === "cases" && options.headline === undefined) o.headline = "Teams that stopped chasing each other";
  const root = sectionRoot(host, "Use cases", "pb-uc");
  rt.onDestroy(() => root.remove());
  let tab = 0;
  let ind = "All";

  function tabsHTML() {
    const p = PERSONAS[tab];
    return `<div class="tabs rv" role="tablist" aria-label="Who it is for">${PERSONAS.map((x, i) => `<button class="chip" role="tab" type="button" aria-selected="${i === tab}" data-t="${i}">${x[0]}</button>`).join("")}</div><div class="card panel rv" role="tabpanel" data-i="1"><div><p class="mono muted">${p[0]}</p><h3 class="serif" style="margin-top:.5em">${p[1]}</h3><ul>${p[2].map((b) => `<li><span>${icon("check", 16)}</span>${b}</li>`).join("")}</ul><div class="met">${p[3].map((m) => `<div><b class="serif">${m[0]}</b><span class="muted" style="font-size:12px">${m[1]}</span></div>`).join("")}</div></div><canvas data-pic="${p[4]}:640:480"></canvas></div>`;
  }
  function casesHTML() {
    const list = CASES.filter((c) => ind === "All" || c[0] === ind);
    return `<div class="tabs rv" role="group" aria-label="Industry">${["All", "Retail", "Studio", "Health"].map((c) => `<button class="chip" type="button" aria-pressed="${c === ind}" data-c="${c}">${c}</button>`).join("")}</div><div class="cs">${list.map((c, i) => `<article class="card cc rv" data-i="${i % 3}" tabindex="0"><span class="mono muted">${c[0]} · ${esc(c[1])}</span><div class="big serif">${c[2]}</div><p style="font-size:14px">${c[3]}</p><q>“${c[4]}”</q><a href="#case">Read the story ${icon("arrow", 14)}</a></article>`).join("")}</div>`;
  }
  function build() {
    applyTone(root, o.tone, o.accent);
    root.innerHTML = `<div class="w"><p class="mono muted rv">Use cases</p><h2 class="serif rv">${esc(o.headline)}</h2>${o.variant === "tabs" ? tabsHTML() : casesHTML()}</div>`;
    fillPics(root);
    reveal(rt, root);
    root.querySelectorAll<HTMLElement>("[data-t]").forEach((b) => (b.onclick = () => ((tab = Number(b.dataset.t)), build())));
    root.querySelectorAll<HTMLElement>("[data-c]").forEach((b) => (b.onclick = () => ((ind = b.dataset.c!), build())));
  }
  build();

  return rt.handle<Options>({
    update(n) {
      const v = o.variant;
      o = { ...o, ...n };
      if (o.variant !== v && n.headline === undefined) o.headline = o.variant === "cases" ? "Teams that stopped chasing each other" : "Built for how small teams really work";
      build();
    },
    replay() {
      tab = 0;
      ind = "All";
      root.scrollTop = 0;
      build();
    },
  });
}
