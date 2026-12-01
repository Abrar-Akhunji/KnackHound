/**
 * Shared-element transition: fullscreen-to-card and card-to-fullscreen (DOM, FLIP-style).
 * A grid of cards. Click one and its picture grows out of the card into a full detail view (the same element
 * moves, it is not swapped); the title travels with it and the detail text fades up. Close or Escape returns it.
 */
import { createRuntime, defaultsOf, type Handle, type ParamDef } from "../_lib/runtime";
import { photo } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "layout", label: "Detail layout", type: "select", options: ["fullscreen", "split"], default: "fullscreen" },
  { key: "cols", label: "Columns", type: "range", min: 2, max: 4, step: 1, default: 3 },
  { key: "duration", label: "Duration (s)", type: "range", min: 0.25, max: 1.4, step: 0.05, default: 0.7 },
  { key: "radius", label: "Card radius (px)", type: "range", min: 0, max: 28, step: 1, default: 14 },
  { key: "accent", label: "Accent", type: "color", default: "#ff5a36" },
  { key: "background", label: "Background", type: "color", default: "#f3f0e7" },
];
export interface Options {
  layout: "fullscreen" | "split";
  cols: number;
  duration: number;
  radius: number;
  accent: string;
  background: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `
.pb-se{position:absolute;inset:0;overflow:hidden;font-family:"Geist",system-ui,sans-serif;color:#16150f}
.pb-se .grid{position:absolute;inset:0;padding:5%;box-sizing:border-box;display:grid;gap:3%;align-content:center;transition:opacity .35s,transform .5s}
.pb-se.open .grid{opacity:0;transform:scale(.96)}
.pb-se .card{position:relative;border:0;padding:0;background:none;cursor:pointer;text-align:left;font:inherit;color:inherit;min-width:0}
.pb-se .card .ph{position:relative;aspect-ratio:4/3;overflow:hidden;background:#ccc}
.pb-se .card canvas{width:100%;height:100%;display:block;object-fit:cover}
.pb-se .card b{display:block;margin-top:8px;font:400 clamp(14px,2.2vw,22px)/1.1 "Instrument Serif",Georgia,serif}
.pb-se .card i{font:500 9px/1 "Geist Mono",monospace;letter-spacing:.1em;text-transform:uppercase;opacity:.55;font-style:normal}
.pb-se .card:focus-visible{outline:2px solid var(--ac);outline-offset:4px}
.pb-se .fly{position:absolute;overflow:hidden;z-index:5;will-change:left,top,width,height}
.pb-se .fly canvas{width:100%;height:100%;display:block;object-fit:cover}
.pb-se .detail{position:absolute;z-index:6;opacity:0;pointer-events:none;transition:opacity .4s;padding:6%;box-sizing:border-box;display:flex;flex-direction:column;justify-content:flex-end;color:#fff}
.pb-se .detail.on{opacity:1;pointer-events:auto}
.pb-se .detail.split{color:#16150f;justify-content:center}
.pb-se .detail h3{margin:0 0 .3em;font:400 clamp(30px,7vw,84px)/.95 "Instrument Serif",Georgia,serif}
.pb-se .detail p{margin:0;max-width:30em;font:400 clamp(12px,1.6vw,16px)/1.5 "Geist",sans-serif;opacity:.9}
.pb-se .close{position:absolute;z-index:8;right:14px;top:14px;width:36px;height:36px;border-radius:50%;border:0;background:#fff;color:#111;cursor:pointer;opacity:0;pointer-events:none;transition:opacity .3s;font:500 18px/1 "Geist",sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.25)}
.pb-se.open .close{opacity:1;pointer-events:auto}
`;
const TITLES = ["Harbour Light", "Paper Garden", "Night Bakery", "Studio Four", "Slow Coast", "Open Kiln", "Field Radio", "Tin Roof"];
const BLURBS = [
  "A quiet study of morning light across a working harbour.",
  "Folded botanicals and the small architecture of leaves.",
  "Bread, steam and the hour before the city wakes.",
  "Four desks, one window and a lot of coffee.",
  "A long walk along a coastline that keeps changing.",
  "The glow of a kiln and what comes out of it.",
  "Voices from a radio left on in an empty field.",
  "Rain on corrugated metal, recorded for a week.",
];

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-shared-element", css);
  let o: Options = { ...defaults, ...options };
  const root = host.ownerDocument.createElement("div");
  root.className = "pb-se";
  const grid = host.ownerDocument.createElement("div");
  grid.className = "grid";
  const close = host.ownerDocument.createElement("button");
  close.className = "close";
  close.type = "button";
  close.setAttribute("aria-label", "Close detail");
  close.textContent = "×";
  root.append(grid, close);
  host.appendChild(root);
  rt.onDestroy(() => root.remove());
  let openIdx = -1;
  let fly: HTMLElement | null = null;
  let detail: HTMLElement | null = null;
  let home: HTMLElement | null = null;
  let timer = 0;

  const rectIn = (el: HTMLElement) => {
    const a = el.getBoundingClientRect();
    const b = root.getBoundingClientRect();
    return { left: a.left - b.left, top: a.top - b.top, width: a.width, height: a.height };
  };
  const place = (el: HTMLElement, r: { left: number; top: number; width: number; height: number }, radius: number) => {
    el.style.left = `${r.left}px`;
    el.style.top = `${r.top}px`;
    el.style.width = `${r.width}px`;
    el.style.height = `${r.height}px`;
    el.style.borderRadius = `${radius}px`;
  };
  const target = () => {
    const W = root.clientWidth;
    const H = root.clientHeight;
    return o.layout === "split" ? { left: 0, top: 0, width: W * 0.52, height: H } : { left: 0, top: 0, width: W, height: H };
  };
  function build() {
    grid.replaceChildren();
    root.style.background = o.background;
    root.style.setProperty("--ac", o.accent);
    grid.style.gridTemplateColumns = `repeat(${o.cols}, minmax(0,1fr))`;
    const n = o.cols * 2;
    for (let i = 0; i < n; i++) {
      const b = host.ownerDocument.createElement("button");
      b.type = "button";
      b.className = "card";
      b.setAttribute("aria-label", `Open ${TITLES[i % TITLES.length]}`);
      const ph = host.ownerDocument.createElement("div");
      ph.className = "ph";
      ph.style.borderRadius = `${o.radius}px`;
      const cv = host.ownerDocument.createElement("canvas");
      cv.width = 480;
      cv.height = 360;
      cv.getContext("2d")!.drawImage(photo(i * 4 + 70, 480, 360), 0, 0);
      ph.appendChild(cv);
      b.append(ph);
      b.insertAdjacentHTML("beforeend", `<b>${TITLES[i % TITLES.length]}</b><i>№ ${String(i + 1).padStart(2, "0")}</i>`);
      b.onclick = () => openCard(i, b);
      grid.appendChild(b);
    }
  }
  function openCard(i: number, card: HTMLElement) {
    if (openIdx >= 0) return;
    openIdx = i;
    home = card;
    const ph = card.querySelector<HTMLElement>(".ph")!;
    const from = rectIn(ph);
    fly = host.ownerDocument.createElement("div");
    fly.className = "fly";
    const cv = host.ownerDocument.createElement("canvas");
    cv.width = 960;
    cv.height = 720;
    cv.getContext("2d")!.drawImage(photo(i * 4 + 70, 960, 720), 0, 0);
    fly.appendChild(cv);
    const dur = rt.reduced ? 0 : o.duration;
    fly.style.transition = `left ${dur}s cubic-bezier(.7,0,.2,1),top ${dur}s cubic-bezier(.7,0,.2,1),width ${dur}s cubic-bezier(.7,0,.2,1),height ${dur}s cubic-bezier(.7,0,.2,1),border-radius ${dur}s`;
    place(fly, from, o.radius);
    root.appendChild(fly);
    ph.style.visibility = "hidden";
    detail = host.ownerDocument.createElement("div");
    detail.className = "detail" + (o.layout === "split" ? " split" : "");
    const T = target();
    detail.style.cssText = `left:${o.layout === "split" ? T.width : 0}px;top:0;width:${o.layout === "split" ? root.clientWidth - T.width : root.clientWidth}px;height:${root.clientHeight}px`;
    detail.innerHTML = `<h3>${TITLES[i % TITLES.length]}</h3><p>${BLURBS[i % BLURBS.length]}</p>`;
    root.appendChild(detail);
    root.classList.add("open");
    void fly.offsetWidth; // commit the start rectangle so the transition runs
    place(fly, T, 0);
    timer = rt.timeout(() => detail?.classList.add("on"), dur * 600);
    close.focus();
  }
  function closeCard() {
    if (openIdx < 0 || !fly || !home) return;
    const ph = home.querySelector<HTMLElement>(".ph")!;
    const dur = rt.reduced ? 0 : o.duration;
    detail?.classList.remove("on");
    root.classList.remove("open");
    place(fly, rectIn(ph), o.radius);
    const f = fly;
    const d = detail;
    const h = home;
    openIdx = -1;
    fly = detail = home = null;
    timer = rt.timeout(() => {
      f.remove();
      d?.remove();
      ph.style.visibility = "";
      h.focus();
    }, dur * 1000 + 30);
  }
  close.onclick = closeCard;
  rt.on<KeyboardEvent>(host.ownerDocument, "keydown", (e) => e.key === "Escape" && closeCard());
  build();
  rt.onDestroy(() => clearTimeout(timer));

  return rt.handle<Options>({
    update(n) {
      const rebuild = n.cols !== undefined || n.radius !== undefined || n.accent !== undefined;
      o = { ...o, ...n };
      root.style.background = o.background;
      if (rebuild || n.layout !== undefined) {
        fly?.remove();
        detail?.remove();
        fly = detail = home = null;
        openIdx = -1;
        root.classList.remove("open");
        build();
      }
    },
    replay() {
      if (openIdx >= 0) closeCard();
      else (grid.querySelector(".card") as HTMLElement | null)?.click();
    },
  });
}
