/**
 * Pricing section (variants: studio, choice, license, tiers).
 *  studio  - three plan cards with a working monthly / yearly switch
 *  choice  - a plan chooser: radio cards plus a seats slider that updates a live summary
 *  license - a licence comparison table with an expandable detail per licence
 *  tiers   - a compact four-column comparison with a highlighted plan and a feature matrix
 * All names, prices and copy are invented demo content.
 */
import { createRuntime, defaultsOf, type Handle, type ParamDef } from "../_lib/runtime";
import { applyTone, BASE_CSS, esc, reveal, sectionRoot, TONES, type Tone } from "../_lib/section";

export const params: ParamDef[] = [
  { key: "variant", label: "Variant", type: "select", options: ["studio", "choice", "license", "tiers"], default: "studio" },
  { key: "headline", label: "Headline", type: "text", default: "Pay for what you ship" },
  { key: "yearly", label: "Yearly billing", type: "bool", default: false },
  { key: "discount", label: "Yearly discount (%)", type: "range", min: 0, max: 40, step: 1, default: 20 },
  { key: "currency", label: "Currency symbol", type: "text", default: "$" },
  { key: "tone", label: "Tone", type: "select", options: TONES, default: "light" },
  { key: "accent", label: "Accent", type: "color", default: "#2d6bff" },
];
export interface Options {
  variant: "studio" | "choice" | "license" | "tiers";
  headline: string;
  yearly: boolean;
  discount: number;
  currency: string;
  tone: Tone;
  accent: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `${BASE_CSS}
.pb-pr .w{max-width:1040px;margin:0 auto;padding:clamp(28px,6vw,72px) clamp(16px,4vw,40px)}
.pb-pr .top{text-align:center;margin-bottom:2.2em}
.pb-pr h1{font-size:clamp(34px,6vw,76px);line-height:.95}
.pb-pr .sw{display:inline-flex;margin-top:1.4em;border:1px solid var(--line);border-radius:999px;padding:4px;gap:2px}
.pb-pr .sw button{border:0;background:transparent;color:inherit;padding:.6em 1.2em;border-radius:999px;cursor:pointer;font:500 13px/1 "Geist",sans-serif}
.pb-pr .sw button[aria-pressed="true"]{background:var(--fg);color:var(--bg)}
.pb-pr .sw em{font-style:normal;color:var(--ac);margin-left:.4em;font-size:11px}
.pb-pr .cols{display:grid;grid-template-columns:repeat(var(--n,3),minmax(0,1fr));gap:14px;align-items:stretch}
@media (max-width:640px){.pb-pr .cols{grid-template-columns:1fr}}
.pb-pr .plan{padding:1.6em;display:flex;flex-direction:column;gap:1em;position:relative;transition:transform .3s,box-shadow .3s}
.pb-pr .plan:hover{transform:translateY(-4px);box-shadow:0 20px 40px rgba(0,0,0,.1)}
.pb-pr .plan.hot{background:var(--fg);color:var(--bg);border-color:var(--fg)}
.pb-pr .plan.hot .muted{color:color-mix(in srgb,var(--bg) 65%,transparent)}
.pb-pr .plan.hot .btn{background:var(--ac);color:var(--on-ac)}
.pb-pr .price{font-size:clamp(40px,5vw,60px);line-height:1}
.pb-pr .price small{font:500 13px/1 "Geist",sans-serif;opacity:.6}
.pb-pr .plan ul{display:grid;gap:.6em;font-size:14px}
.pb-pr .plan li{display:flex;gap:.6em;align-items:baseline}
.pb-pr .plan li::before{content:"";width:.9em;height:.5em;border-left:2px solid var(--ac);border-bottom:2px solid var(--ac);transform:rotate(-45deg) translateY(-.2em);flex:none}
.pb-pr .tag{position:absolute;right:1em;top:1em;background:var(--ac);color:var(--on-ac);border-radius:999px;padding:.4em .8em}
.pb-pr .ch{display:grid;grid-template-columns:1.2fr 1fr;gap:14px}
@media (max-width:640px){.pb-pr .ch{grid-template-columns:1fr}}
.pb-pr .opt{display:flex;gap:1em;padding:1.1em 1.2em;cursor:pointer;align-items:center;margin-bottom:10px;transition:border-color .2s,background .2s}
.pb-pr .opt input{width:auto;accent-color:var(--ac)}
.pb-pr .opt:has(input:checked){border-color:var(--ac);background:color-mix(in srgb,var(--ac) 9%,var(--card))}
.pb-pr .opt b{display:block;font-size:16px}
.pb-pr .sum{padding:1.6em;position:sticky;top:12px;align-self:start}
.pb-pr .sum input[type=range]{padding:0;border:0;accent-color:var(--ac)}
.pb-pr .tot{font-size:clamp(40px,6vw,64px);line-height:1;margin:.3em 0}
.pb-pr table{width:100%;border-collapse:collapse;font-size:14px}
.pb-pr th,.pb-pr td{text-align:left;padding:.9em .8em;border-bottom:1px solid var(--line);vertical-align:top}
.pb-pr th[scope=col]{font:500 11px/1 "Geist Mono",monospace;text-transform:uppercase;letter-spacing:.1em;color:var(--muted)}
.pb-pr td.y{color:var(--ac);font-weight:600}
.pb-pr td.n{opacity:.35}
.pb-pr details{padding:1em 1.2em;margin-top:10px}
.pb-pr summary{cursor:pointer;font-weight:500;list-style:none;display:flex;justify-content:space-between}
.pb-pr summary::after{content:"+";transition:transform .2s}
.pb-pr details[open] summary::after{transform:rotate(45deg)}
.pb-pr details p{margin-top:.8em;font-size:14px;color:var(--muted);line-height:1.6}
.pb-pr .hl{background:color-mix(in srgb,var(--ac) 8%,transparent)}
`;
const PLANS = [
  { n: "Solo", d: "For one person shipping side projects.", p: 12, f: ["1 workspace", "Unlimited drafts", "Community support"] },
  { n: "Studio", d: "For small teams with real deadlines.", p: 32, f: ["5 workspaces", "Version history", "Shared libraries", "Priority support"], hot: true },
  { n: "Agency", d: "For many clients under one roof.", p: 79, f: ["Unlimited workspaces", "Client portals", "SSO", "Dedicated manager"] },
];
const LIC = [
  ["Personal", 29, "One person, personal and non-commercial projects.", "Use in portfolios, study and hobby work. Not for client or paid work."],
  ["Commercial", 79, "One person, any number of client projects.", "Use in paid client work and your own products, up to 100,000 monthly visitors."],
  ["Extended", 249, "A whole team and unlimited audience.", "Use by up to 10 people on unlimited projects and unlimited traffic, including SaaS products."],
] as const;
const MATRIX: [string, boolean[]][] = [["Projects", [true, true, true, true]], ["Version history", [false, true, true, true]], ["Shared libraries", [false, true, true, true]], ["Client portals", [false, false, true, true]], ["Single sign-on", [false, false, false, true]], ["Audit log", [false, false, false, true]]];

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-section-pricing", css);
  let o: Options = { ...defaults, ...options };
  const root = sectionRoot(host, "Pricing", "pb-pr");
  rt.onDestroy(() => root.remove());
  let choice = 1;
  let seats = 5;

  const price = (p: number) => Math.round(o.yearly ? p * (1 - o.discount / 100) : p);
  const per = () => (o.yearly ? "/mo, billed yearly" : "/mo");
  const switcher = () => `<div class="sw" role="group" aria-label="Billing period"><button type="button" data-y="0" aria-pressed="${!o.yearly}">Monthly</button><button type="button" data-y="1" aria-pressed="${o.yearly}">Yearly<em>−${o.discount}%</em></button></div>`;
  const totalHtml = () => `${esc(o.currency)}${price(PLANS[choice].p) * seats}<small style="font:500 13px 'Geist';opacity:.6"> ${per()}</small>`;
  function build() {
    applyTone(root, o.tone, o.accent);
    const head = `<div class="top rv"><p class="mono muted">Pricing</p><h1 class="serif" style="margin-top:.4em">${esc(o.headline)}</h1>${o.variant === "license" ? "" : switcher()}</div>`;
    let body: string;
    if (o.variant === "studio") {
      body = `<div class="cols" style="--n:3">${PLANS.map((p, i) => `<article class="plan card rv ${p.hot ? "hot" : ""}" data-i="${i}">${p.hot ? '<span class="tag mono">Popular</span>' : ""}<h2 class="serif" style="font-size:28px">${p.n}</h2><p class="muted" style="font-size:14px">${p.d}</p><div class="price serif">${esc(o.currency)}${price(p.p)}<small> ${per()}</small></div><ul>${p.f.map((f) => `<li>${f}</li>`).join("")}</ul><a class="btn${p.hot ? " acc" : ""}" href="#" style="margin-top:auto">Choose ${p.n}</a></article>`).join("")}</div>`;
    } else if (o.variant === "choice") {
      const p = PLANS[choice];
      body = `<div class="ch"><div role="radiogroup" aria-label="Plan">${PLANS.map((q, i) => `<label class="opt card rv"><input type="radio" name="plan" value="${i}" ${i === choice ? "checked" : ""}><span><b>${q.n}</b><span class="muted" style="font-size:13px">${q.d}</span></span><span class="serif" style="margin-left:auto;font-size:26px">${esc(o.currency)}${price(q.p)}</span></label>`).join("")}</div><aside class="sum card rv" data-i="2"><p class="mono muted">Your plan</p><h2 class="serif" style="font-size:30px;margin-top:.3em">${p.n}</h2><label class="mono muted" style="display:block;margin-top:1.4em">Seats: <b id="seats">${seats}</b></label><input type="range" min="1" max="30" value="${seats}" aria-label="Seats"><div class="tot serif">${totalHtml()}</div><ul class="muted" style="font-size:13px;display:grid;gap:.3em">${p.f.map((f) => `<li>· ${f}</li>`).join("")}</ul><a class="btn acc" href="#" style="width:100%;margin-top:1.2em">Continue</a></aside></div>`;
    } else if (o.variant === "license") {
      body = `<div class="card rv" style="padding:.6em 1em;overflow:auto"><table><thead><tr><th scope="col">Licence</th><th scope="col">Price</th><th scope="col">Who it is for</th></tr></thead><tbody>${LIC.map((l) => `<tr><th scope="row" class="serif" style="font-size:22px">${l[0]}</th><td class="serif" style="font-size:22px">${esc(o.currency)}${l[1]}</td><td>${l[2]}</td></tr>`).join("")}</tbody></table></div>${LIC.map((l, i) => `<details class="card rv" data-i="${i}"><summary>What can I do with the ${l[0]} licence?</summary><p>${l[3]}</p></details>`).join("")}<p style="text-align:center;margin-top:1.6em"><a class="btn acc" href="#">Compare in full</a></p>`;
    } else {
      const four = [...PLANS, { n: "Enterprise", d: "", p: 0, f: [] }];
      body = `<div class="card rv" style="overflow:auto;padding:.4em 1em"><table><thead><tr><th scope="col">Features</th>${four.map((p, i) => `<th scope="col" class="${i === 1 ? "hl" : ""}" style="color:var(--fg)"><span class="serif" style="font-size:22px;text-transform:none;letter-spacing:0">${p.n}</span><br><span class="muted" style="text-transform:none;letter-spacing:0;font-size:13px">${p.p ? `${esc(o.currency)}${price(p.p)}${per()}` : "Custom"}</span></th>`).join("")}</tr></thead><tbody>${MATRIX.map(([f, v]) => `<tr><th scope="row" style="font-weight:500">${f}</th>${v.map((x, i) => `<td class="${x ? "y" : "n"} ${i === 1 ? "hl" : ""}"><span aria-hidden="true">${x ? "●" : "–"}</span><span class="sr">${x ? "Included" : "Not included"}</span></td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    }
    root.innerHTML = `<div class="w">${head}${body}</div>`;
    root.querySelectorAll<HTMLElement>(".sw button").forEach((b) => (b.onclick = () => ((o.yearly = b.dataset.y === "1"), build())));
    root.querySelectorAll<HTMLInputElement>("input[name=plan]").forEach((r) => (r.onchange = () => ((choice = Number(r.value)), build())));
    const rg = root.querySelector<HTMLInputElement>("input[type=range]");
    if (rg)
      rg.oninput = () => {
        seats = Number(rg.value); // update the summary in place so an active drag is never interrupted
        root.querySelector("#seats")!.textContent = String(seats);
        root.querySelector(".tot")!.innerHTML = totalHtml();
      };
    reveal(rt, root);
  }
  build();

  return rt.handle<Options>({
    update(n) {
      o = { ...o, ...n };
      build();
    },
    replay: build,
  });
}
