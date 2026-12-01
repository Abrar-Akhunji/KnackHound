/**
 * Navigation section for the invented product Fieldnote.
 * A sticky bar that shrinks and gains a shadow on scroll, hover/focus/click dropdown menus with arrow-key and Escape
 * support, and a full-height mobile drawer. Page copy below the bar is placeholder so the bar has something to scroll.
 */
import { createRuntime, defaultsOf, type Handle, type ParamDef } from "../_lib/runtime";
import { applyTone, BASE_CSS, esc, icon, sectionRoot, TONES, type Tone } from "../_lib/section";

export const params: ParamDef[] = [
  { key: "brand", label: "Brand name", type: "text", default: "Fieldnote" },
  { key: "cta", label: "Button label", type: "text", default: "Start free" },
  { key: "shrink", label: "Shrink on scroll", type: "bool", default: true },
  { key: "blur", label: "Glass blur (px)", type: "range", min: 0, max: 24, step: 2, default: 12 },
  { key: "tone", label: "Tone", type: "select", options: TONES, default: "light" },
  { key: "accent", label: "Accent", type: "color", default: "#3d5afe" },
];
export interface Options {
  brand: string;
  cta: string;
  shrink: boolean;
  blur: number;
  tone: Tone;
  accent: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `${BASE_CSS}
.pb-nv .bar{position:sticky;top:0;z-index:30;display:flex;align-items:center;gap:clamp(10px,3vw,32px);padding:18px clamp(16px,4vw,40px);background:color-mix(in srgb,var(--bg) 78%,transparent);backdrop-filter:blur(var(--bl,12px));-webkit-backdrop-filter:blur(var(--bl,12px));border-bottom:1px solid transparent;transition:padding .3s,box-shadow .3s,border-color .3s}
.pb-nv.sm .bar{padding-top:10px;padding-bottom:10px;border-color:var(--line);box-shadow:0 10px 30px -18px rgba(20,20,40,.4)}
.pb-nv .logo{display:flex;align-items:center;gap:.5em;font:600 18px/1 "Geist",sans-serif;letter-spacing:-.02em;text-decoration:none}
.pb-nv .logo i{width:22px;height:22px;border-radius:7px;background:var(--ac);display:block;position:relative}.pb-nv .logo i::after{content:"";position:absolute;inset:6px;border-radius:50%;background:var(--bg)}
.pb-nv .links{display:flex;gap:2px;margin-left:12px}
.pb-nv .links>li{position:relative}
.pb-nv .links button,.pb-nv .links>li>a{display:flex;align-items:center;gap:.3em;padding:.6em .9em;border-radius:999px;border:0;background:none;color:inherit;font:500 14px/1 "Geist",sans-serif;cursor:pointer;text-decoration:none;transition:background .2s}
.pb-nv .links button:hover,.pb-nv .links>li>a:hover,.pb-nv .links button[aria-expanded="true"]{background:color-mix(in srgb,var(--fg) 7%,transparent)}
.pb-nv .links button svg{transition:transform .25s}.pb-nv .links button[aria-expanded="true"] svg{transform:rotate(180deg)}
.pb-nv .menu{position:absolute;left:0;top:calc(100% + 8px);min-width:300px;padding:8px;display:grid;gap:2px;opacity:0;visibility:hidden;transform:translateY(6px);transition:opacity .2s,transform .2s,visibility .2s;box-shadow:0 24px 50px -20px rgba(20,20,40,.35)}
.pb-nv .links button[aria-expanded="true"]+.menu{opacity:1;visibility:visible;transform:none}
.pb-nv .menu a{display:grid;grid-template-columns:34px 1fr;gap:10px;align-items:center;padding:10px;border-radius:12px;text-decoration:none}
.pb-nv .menu a:hover,.pb-nv .menu a:focus-visible{background:color-mix(in srgb,var(--ac) 9%,transparent)}
.pb-nv .menu .ic{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:color-mix(in srgb,var(--ac) 14%,transparent);color:var(--ac)}
.pb-nv .menu b{display:block;font-size:14px;font-weight:600}.pb-nv .menu span.s{font-size:12px;color:var(--muted)}
.pb-nv .right{margin-left:auto;display:flex;align-items:center;gap:8px}
.pb-nv .burger{display:none;width:40px;height:40px;border-radius:12px;border:1px solid var(--line);background:none;color:inherit;cursor:pointer;place-items:center}
@media (max-width:760px){.pb-nv .links,.pb-nv .right .login{display:none}.pb-nv .burger{display:grid}}
.pb-nv .dr{position:absolute;inset:0;z-index:50;background:var(--bg);padding:18px clamp(16px,4vw,40px);display:flex;flex-direction:column;gap:6px;clip-path:inset(0 0 0 100%);transition:clip-path .4s cubic-bezier(.2,.8,.2,1),visibility .4s;visibility:hidden}
.pb-nv .dr.open{clip-path:inset(0);visibility:visible}
.pb-nv .dr a{font:500 24px/1.2 "Instrument Serif",Georgia,serif;text-decoration:none;padding:.4em 0;border-bottom:1px solid var(--line)}
.pb-nv .page{padding:clamp(24px,6vw,72px) clamp(16px,4vw,40px);max-width:760px}
.pb-nv .page h1{font-size:clamp(32px,5vw,64px);line-height:1;letter-spacing:-.03em}
.pb-nv .page p{margin-top:1em;color:var(--muted)}.pb-nv .page .sk{height:90px;border-radius:14px;background:var(--card);border:1px solid var(--line);margin-top:14px}
@media (prefers-reduced-motion:reduce){.pb-nv .dr,.pb-nv .menu{transition:none}}
`;
const MENUS: Record<string, [string, string, string][]> = {
  Product: [["layers", "Boards", "Plan the week visually"], ["bolt", "Quick capture", "One key, any app"], ["chart", "Weekly summary", "Friday, written for you"]],
  Resources: [["spark", "Guides", "Short, practical reads"], ["chat", "Community", "Ask, answer, share"], ["globe", "Changelog", "What shipped and when"]],
};

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-section-nav", css);
  let o: Options = { ...defaults, ...options };
  const root = sectionRoot(host, "Navigation", "pb-nv");
  rt.onDestroy(() => root.remove());
  let openMenu = "";

  function setMenu(name: string) {
    openMenu = name;
    root.querySelectorAll<HTMLElement>(".links button").forEach((b) => b.setAttribute("aria-expanded", String(b.dataset.m === name)));
  }
  function drawer(open: boolean) {
    const d = root.querySelector<HTMLElement>(".dr")!;
    d.classList.toggle("open", open);
    root.querySelector(".burger")!.setAttribute("aria-expanded", String(open));
    if (open) d.querySelector<HTMLElement>("a")?.focus();
    else root.querySelector<HTMLElement>(".burger")!.focus();
  }
  function build() {
    applyTone(root, o.tone, o.accent);
    root.style.setProperty("--bl", `${o.blur}px`);
    root.innerHTML = `<header class="bar"><a class="logo" href="#home"><i></i>${esc(o.brand)}</a><nav aria-label="Primary"><ul class="links">${Object.entries(MENUS).map(([k, v]) => `<li><button type="button" aria-expanded="false" aria-haspopup="true" data-m="${k}">${k}${icon("chevron", 14)}</button><div class="card menu">${v.map((i) => `<a href="#${i[1].toLowerCase().replace(/\s+/g, "-")}"><span class="ic">${icon(i[0], 18)}</span><span><b>${i[1]}</b><span class="s">${i[2]}</span></span></a>`).join("")}</div></li>`).join("")}<li><a href="#pricing">Pricing</a></li><li><a href="#about">About</a></li></ul></nav><div class="right"><a class="login btn ghost" href="#login" style="padding:.7em 1.1em">Log in</a><a class="btn acc" href="#start" style="padding:.7em 1.1em">${esc(o.cta)}</a><button class="burger" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="pb-nv-dr">${icon("menu", 20)}</button></div></header><div class="dr" id="pb-nv-dr" role="dialog" aria-label="Menu"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><a class="logo" href="#home" style="border:0;font:600 18px/1 'Geist',sans-serif"><i></i>${esc(o.brand)}</a><button class="burger" style="display:grid" type="button" data-close aria-label="Close menu">${icon("close", 20)}</button></div>${["Product", "Resources", "Pricing", "About", "Log in"].map((l) => `<a href="#${l.toLowerCase().replace(/\s+/g, "-")}">${l}</a>`).join("")}</div><main class="page"><p class="mono muted">Scroll to see the bar shrink</p><h1 class="serif" style="margin-top:.5em">The page under the navigation.</h1><p>Placeholder content so the sticky bar has something to scroll over. Open a menu, tab through it, press Escape, or narrow the preview to see the drawer.</p>${Array.from({ length: 8 }, () => `<div class="sk"></div>`).join("")}</main>`;
    root.querySelectorAll<HTMLElement>(".links button").forEach((b) => {
      const li = b.parentElement!;
      b.onclick = () => setMenu(openMenu === b.dataset.m ? "" : b.dataset.m!);
      li.onmouseenter = () => matchMedia("(hover:hover)").matches && setMenu(b.dataset.m!);
      li.onmouseleave = () => setMenu("");
      li.onkeydown = (e) => {
        if (e.key === "Escape") {
          setMenu("");
          b.focus();
        }
        if (e.key === "ArrowDown" && openMenu === b.dataset.m) {
          e.preventDefault();
          const items = [...li.querySelectorAll<HTMLElement>(".menu a")];
          const i = items.indexOf(document.activeElement as HTMLElement);
          items[Math.min(items.length - 1, i + 1)]?.focus();
        }
        if (e.key === "ArrowUp" && openMenu === b.dataset.m) {
          e.preventDefault();
          const items = [...li.querySelectorAll<HTMLElement>(".menu a")];
          const i = items.indexOf(document.activeElement as HTMLElement);
          (i <= 0 ? b : items[i - 1]).focus();
        }
      };
      li.addEventListener("focusout", (e) => {
        if (!li.contains((e as FocusEvent).relatedTarget as Node)) setMenu("");
      });
    });
    root.querySelectorAll<HTMLElement>(".burger").forEach((b) => (b.onclick = () => drawer(!b.hasAttribute("data-close"))));
    root.querySelector<HTMLElement>(".dr")!.onkeydown = (e) => e.key === "Escape" && drawer(false);
  }
  build();
  rt.on(root, "scroll", () => root.classList.toggle("sm", o.shrink && root.scrollTop > 24), { passive: true });

  return rt.handle<Options>({
    update(n) {
      o = { ...o, ...n };
      build();
    },
    replay() {
      root.scrollTop = 0;
      root.classList.remove("sm");
      build();
    },
  });
}
