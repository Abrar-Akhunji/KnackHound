/**
 * Footer section for the invented company Fieldnote.
 * Newsletter signup with validation (demo only), four link columns that collapse into accordions on narrow widths,
 * a back-to-top button, and a giant wordmark whose gradient follows the pointer.
 */
import { createRuntime, defaultsOf, type Handle, type ParamDef } from "../_lib/runtime";
import { applyTone, BASE_CSS, esc, icon, reveal, sectionRoot, TONES, type Tone } from "../_lib/section";

export const params: ParamDef[] = [
  { key: "brand", label: "Brand name", type: "text", default: "Fieldnote" },
  { key: "tagline", label: "Tagline", type: "text", default: "Plan the week. Keep the notes." },
  { key: "year", label: "Year", type: "text", default: "2026" },
  { key: "wordmark", label: "Giant wordmark", type: "bool", default: true },
  { key: "tone", label: "Tone", type: "select", options: TONES, default: "ink" },
  { key: "accent", label: "Accent", type: "color", default: "#ffb84d" },
];
export interface Options {
  brand: string;
  tagline: string;
  year: string;
  wordmark: boolean;
  tone: Tone;
  accent: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `${BASE_CSS}
.pb-ft .w{max-width:1120px;margin:0 auto;padding:clamp(28px,6vw,72px) clamp(16px,4vw,40px) 0;min-height:100%;display:flex;flex-direction:column}
.pb-ft .top{display:grid;grid-template-columns:minmax(0,1.2fr) repeat(3,minmax(0,.7fr));gap:clamp(18px,3vw,40px)}
@media (max-width:760px){.pb-ft .top{grid-template-columns:1fr}}
.pb-ft h2{font-size:clamp(24px,3.2vw,40px);line-height:1.05;letter-spacing:-.02em;max-width:12em}
.pb-ft form{display:flex;gap:8px;margin-top:1.2em;max-width:380px}.pb-ft form input{border-radius:999px;padding:.8em 1.1em}
.pb-ft .msg{font-size:12px;min-height:1.4em;margin-top:.6em;color:var(--muted)}
.pb-ft .col h3{font:500 10px/1 "Geist Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin-bottom:1em}
.pb-ft .col button.h{display:none}
.pb-ft .col ul{display:grid;gap:.6em}.pb-ft .col a{text-decoration:none;font-size:14px;opacity:.85;transition:opacity .2s,padding .2s}.pb-ft .col a:hover,.pb-ft .col a:focus-visible{opacity:1;padding-left:4px;color:var(--ac)}
@media (max-width:760px){.pb-ft .col{border-top:1px solid var(--line)}.pb-ft .col h3{display:none}.pb-ft .col button.h{display:flex;width:100%;justify-content:space-between;align-items:center;background:none;border:0;color:inherit;padding:14px 0;font:500 14px/1 "Geist",sans-serif;cursor:pointer}.pb-ft .col ul{display:none;padding-bottom:14px}.pb-ft .col.open ul{display:grid}.pb-ft .col button.h svg{transition:transform .3s}.pb-ft .col.open button.h svg{transform:rotate(180deg)}}
.pb-ft .bar{display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center;margin-top:clamp(24px,5vw,56px);padding:16px 0;border-top:1px solid var(--line);font-size:12px;color:var(--muted)}
.pb-ft .word{font-size:clamp(70px,22vw,260px);line-height:.8;letter-spacing:-.05em;text-align:center;margin-top:auto;padding-top:.1em;overflow:hidden;background:radial-gradient(circle 320px at var(--mx,50%) var(--my,50%),var(--ac),color-mix(in srgb,var(--fg) 14%,transparent) 70%);-webkit-background-clip:text;background-clip:text;color:transparent;user-select:none;white-space:nowrap}
`;
const COLS: [string, string[]][] = [
  ["Product", ["Boards", "Notes", "Weekly summary", "Pricing", "Changelog"]],
  ["Company", ["About", "Team", "Careers", "Press", "Contact"]],
  ["Resources", ["Guides", "Templates", "Help centre", "Status", "Privacy"]],
];

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-section-footer", css);
  let o: Options = { ...defaults, ...options };
  const root = sectionRoot(host, "Footer", "pb-ft");
  rt.onDestroy(() => root.remove());

  function build() {
    applyTone(root, o.tone, o.accent);
    root.innerHTML = `<div class="w"><div class="top"><div class="rv"><h2 class="serif">${esc(o.tagline)}</h2><form novalidate aria-label="Newsletter"><input type="email" name="email" placeholder="you@company.com" aria-label="Email address" autocomplete="email"><button class="btn acc" type="submit">Subscribe</button></form><p class="msg" role="status" aria-live="polite">One short email a month. Demo only: nothing is sent.</p></div>${COLS.map((c, i) => `<nav class="col rv" data-i="${i + 1}" aria-label="${c[0]}"><h3>${c[0]}</h3><button class="h" type="button" aria-expanded="false">${c[0]}${icon("chevron", 16)}</button><ul>${c[1].map((l) => `<li><a href="#${l.toLowerCase().replace(/\s+/g, "-")}">${l}</a></li>`).join("")}</ul></nav>`).join("")}</div><div class="bar"><span>© ${esc(o.year)} ${esc(o.brand)}. All names are invented.</span><span style="display:flex;gap:16px;align-items:center"><a href="#terms">Terms</a><a href="#privacy">Privacy</a><button class="btn ghost" type="button" data-top style="padding:.6em 1em">Back to top ${icon("arrow", 14).replace("<path", '<path transform="rotate(-90 12 12)"')}</button></span></div>${o.wordmark ? `<div class="word serif" aria-hidden="true">${esc(o.brand)}</div>` : ""}</div>`;
    reveal(rt, root);
    const form = root.querySelector<HTMLFormElement>("form")!;
    const msg = root.querySelector<HTMLElement>(".msg")!;
    form.onsubmit = (e) => {
      e.preventDefault();
      const v = (form.elements.namedItem("email") as HTMLInputElement).value.trim();
      const ok = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
      (form.elements.namedItem("email") as HTMLInputElement).setAttribute("aria-invalid", String(!ok));
      msg.textContent = ok ? `Thanks. In a real site ${v} would be added to the list now.` : "That does not look like an email address.";
    };
    root.querySelectorAll<HTMLElement>(".col").forEach((c) => {
      const b = c.querySelector<HTMLElement>("button.h")!;
      b.onclick = () => {
        const open = c.classList.toggle("open");
        b.setAttribute("aria-expanded", String(open));
      };
    });
    root.querySelector<HTMLElement>("[data-top]")!.onclick = () => root.scrollTo({ top: 0, behavior: rt.reduced ? "auto" : "smooth" });
    const word = root.querySelector<HTMLElement>(".word");
    if (word) {
      rt.on<PointerEvent>(word, "pointermove", (e) => {
        const r = word.getBoundingClientRect();
        word.style.setProperty("--mx", `${e.clientX - r.left}px`);
        word.style.setProperty("--my", `${e.clientY - r.top}px`);
      });
    }
  }
  build();

  return rt.handle<Options>({
    update(n) {
      o = { ...o, ...n };
      build();
    },
    replay() {
      root.scrollTop = 0;
      build();
    },
  });
}
