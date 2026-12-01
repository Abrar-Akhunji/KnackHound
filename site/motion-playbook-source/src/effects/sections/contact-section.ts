/**
 * Contact section for the invented company Fieldnote.
 * A form with live validation, a topic picker, an accessible success state, plus office cards and a copy-email button.
 * Nothing is sent anywhere: submitting only shows the success panel. Replace the submit handler with your endpoint.
 */
import { createRuntime, defaultsOf, type Handle, type ParamDef } from "../_lib/runtime";
import { applyTone, BASE_CSS, esc, icon, reveal, sectionRoot, TONES, type Tone } from "../_lib/section";

export const params: ParamDef[] = [
  { key: "headline", label: "Headline", type: "text", default: "Tell us what you are trying to do" },
  { key: "email", label: "Contact email", type: "text", default: "hello@fieldnote.example" },
  { key: "minLength", label: "Minimum message length", type: "range", min: 0, max: 80, step: 5, default: 20 },
  { key: "tone", label: "Tone", type: "select", options: TONES, default: "light" },
  { key: "accent", label: "Accent", type: "color", default: "#3d5afe" },
];
export interface Options {
  headline: string;
  email: string;
  minLength: number;
  tone: Tone;
  accent: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `${BASE_CSS}
.pb-ct .w{max-width:1040px;margin:0 auto;padding:clamp(28px,6vw,72px) clamp(16px,4vw,40px)}
.pb-ct h2{font-size:clamp(28px,4.4vw,56px);line-height:1;letter-spacing:-.03em;margin:.4em 0 .6em;max-width:11em}
.pb-ct .cols{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:clamp(16px,3vw,40px);align-items:start}
@media (max-width:760px){.pb-ct .cols{grid-template-columns:1fr}}
.pb-ct form{padding:clamp(16px,3vw,28px);display:grid;gap:14px}
.pb-ct label{display:grid;gap:6px;font-size:13px;font-weight:500}
.pb-ct .two{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media (max-width:520px){.pb-ct .two{grid-template-columns:1fr}}
.pb-ct [aria-invalid="true"]{border-color:#d33a2c}
.pb-ct .err{color:#d33a2c;font-size:12px;min-height:1.1em;font-weight:400}
.pb-ct textarea{min-height:110px;resize:vertical}
.pb-ct .ok{padding:clamp(24px,5vw,44px);text-align:center;display:grid;gap:10px;justify-items:center}
.pb-ct .ok .ic{width:52px;height:52px;border-radius:50%;background:var(--ac);color:var(--on-ac);display:grid;place-items:center;animation:pb-ct-pop .5s cubic-bezier(.3,1.6,.4,1) both}
@keyframes pb-ct-pop{from{transform:scale(.3);opacity:0}}
@media (prefers-reduced-motion:reduce){.pb-ct .ok .ic{animation:none}}
.pb-ct .side{display:grid;gap:12px}.pb-ct .side .card{padding:18px}
.pb-ct .side h3{font-size:15px;font-weight:600}.pb-ct .side p{font-size:13px;color:var(--muted);margin-top:.3em}
.pb-ct .cp{display:inline-flex;align-items:center;gap:.5em;margin-top:.7em;font-size:13px}
`;
const TOPICS = ["A question about pricing", "Help with my workspace", "Partnerships", "Press", "Something else"];

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-section-contact", css);
  let o: Options = { ...defaults, ...options };
  const root = sectionRoot(host, "Contact", "pb-ct");
  rt.onDestroy(() => root.remove());
  let sent: string | null = null;

  function build() {
    applyTone(root, o.tone, o.accent);
    root.innerHTML = `<div class="w"><p class="mono muted rv">Contact</p><h2 class="serif rv">${esc(o.headline)}</h2><div class="cols"><div class="rv" data-i="1">${sent ? `<div class="card ok" role="status"><span class="ic">${icon("check", 24)}</span><h3 class="serif" style="font-size:28px">Thanks, ${esc(sent)}.</h3><p class="muted" style="font-size:14px;max-width:26em">This is a demo, so nothing was sent. In your site, post the form to your own endpoint and show this panel on success.</p><button class="btn ghost" type="button" data-again>Send another</button></div>` : `<form class="card" novalidate><div class="two"><label>Your name<input name="name" autocomplete="name" required><span class="err" data-e="name"></span></label><label>Email<input name="email" type="email" autocomplete="email" required><span class="err" data-e="email"></span></label></div><label>Topic<select name="topic">${TOPICS.map((t) => `<option>${t}</option>`).join("")}</select></label><label>Message<textarea name="msg" required></textarea><span class="err" data-e="msg"></span></label><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="btn acc" type="submit">Send message ${icon("arrow", 14)}</button><span class="muted" style="font-size:12px">We reply within one working day.</span></div></form>`}</div><div class="side"><div class="card rv" data-i="2"><h3>Email</h3><p>${esc(o.email)}</p><button class="btn ghost cp" type="button" data-copy>${icon("mail", 14)} Copy address</button></div><div class="card rv" data-i="3"><h3>Studio</h3><p>14 Harbour Row, Floor 2<br>Open Monday to Thursday, 9 to 5</p></div><div class="card rv" data-i="4"><h3>Support hours</h3><p>Weekdays 8 to 6, in your time zone.</p></div></div></div></div>`;
    reveal(rt, root);
    const form = root.querySelector<HTMLFormElement>("form");
    const again = root.querySelector<HTMLElement>("[data-again]");
    if (again)
      again.onclick = () => {
        sent = null;
        build();
      };
    const cp = root.querySelector<HTMLElement>("[data-copy]");
    if (cp)
      cp.onclick = async () => {
        try {
          await navigator.clipboard.writeText(o.email);
          cp.textContent = "Copied";
        } catch {
          cp.textContent = "Press Ctrl/Cmd+C to copy";
        }
        rt.timeout(() => build(), 1500);
      };
    if (!form) return;
    const check = (el: HTMLInputElement | HTMLTextAreaElement): string => {
      const v = el.value.trim();
      if (el.name === "name") return v ? "" : "Please tell us your name.";
      if (el.name === "email") return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) ? "" : "Enter an email like name@company.com.";
      if (el.name === "msg") return v.length >= o.minLength ? "" : `Please write at least ${o.minLength} characters (${v.length} so far).`;
      return "";
    };
    const mark = (el: HTMLInputElement | HTMLTextAreaElement) => {
      const m = check(el);
      el.setAttribute("aria-invalid", String(!!m));
      const e = form.querySelector<HTMLElement>(`[data-e="${el.name}"]`);
      if (e) e.textContent = m;
      el.setAttribute("aria-describedby", e ? `e-${el.name}` : "");
      if (e) e.id = `e-${el.name}`;
      return !m;
    };
    form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input,textarea").forEach((el) => {
      el.addEventListener("blur", () => mark(el));
      el.addEventListener("input", () => el.getAttribute("aria-invalid") === "true" && mark(el));
    });
    form.onsubmit = (e) => {
      e.preventDefault();
      const els = [...form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input,textarea")];
      const bad = els.filter((el) => !mark(el));
      if (bad.length) {
        bad[0].focus();
        return;
      }
      sent = (form.elements.namedItem("name") as HTMLInputElement).value.trim().split(" ")[0];
      build();
      root.querySelector<HTMLElement>(".ok")?.setAttribute("tabindex", "-1");
      root.querySelector<HTMLElement>(".ok")?.focus();
    };
  }
  build();

  return rt.handle<Options>({
    update(n) {
      o = { ...o, ...n };
      build();
    },
    replay() {
      sent = null;
      root.scrollTop = 0;
      build();
    },
  });
}
