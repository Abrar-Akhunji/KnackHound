/**
 * Vinyl hero (CSS + SVG).
 * A record slides out of its sleeve and spins while the tonearm drops onto it; pick a track and the label colour
 * changes. Purely visual: no audio is played.
 */
import { createRuntime, defaultsOf, type Handle, type ParamDef } from "../_lib/runtime";
import { applyTone, BASE_CSS, esc, fillPics, reveal, sectionRoot, TONES, type Tone } from "../_lib/section";

export const params: ParamDef[] = [
  { key: "title", label: "Album title", type: "text", default: "Low Tide Hours" },
  { key: "artist", label: "Artist", type: "text", default: "The Paper Lanterns" },
  { key: "playing", label: "Playing", type: "bool", default: true },
  { key: "rpm", label: "Speed (seconds per turn)", type: "range", min: 1, max: 8, step: 0.1, default: 2.6 },
  { key: "tone", label: "Tone", type: "select", options: TONES, default: "dark" },
  { key: "accent", label: "Accent", type: "color", default: "#ff6a3d" },
];
export interface Options {
  title: string;
  artist: string;
  playing: boolean;
  rpm: number;
  tone: Tone;
  accent: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `${BASE_CSS}
.pb-hv .grid{min-height:100%;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:4%;align-items:center;padding:clamp(20px,5vw,64px)}
@media (max-width:620px){.pb-hv .grid{grid-template-columns:1fr;align-content:center;gap:24px}}
.pb-hv h1{font-size:clamp(40px,8vw,104px);line-height:.9}
.pb-hv .trk{margin-top:1.6em;display:grid;gap:2px}
.pb-hv .trk button{display:grid;grid-template-columns:2em 1fr auto;gap:.8em;align-items:baseline;text-align:left;background:none;border:0;border-top:1px solid var(--line);padding:.7em 0;color:inherit;cursor:pointer;font:500 14px/1.2 "Geist",sans-serif;transition:padding .25s}
.pb-hv .trk button[aria-current="true"]{color:var(--ac);padding-left:.5em}
.pb-hv .trk button:hover{padding-left:.5em}
.pb-hv .deck{position:relative;aspect-ratio:1.5;width:100%}
.pb-hv .sleeve{position:absolute;left:0;top:7%;width:62%;aspect-ratio:1;border-radius:6px;overflow:hidden;box-shadow:0 24px 50px rgba(0,0,0,.45);z-index:2}
.pb-hv .sleeve canvas{width:100%;height:100%;display:block}
.pb-hv .sleeve::after{content:"";position:absolute;inset:0;background:linear-gradient(120deg,rgba(255,255,255,.18),transparent 40%)}
.pb-hv .disc{position:absolute;left:30%;top:7%;width:62%;aspect-ratio:1;z-index:1;transition:left .9s cubic-bezier(.2,.8,.2,1)}
.pb-hv .deck.out .disc{left:36%}
.pb-hv .rec{position:absolute;inset:0;border-radius:50%;background:repeating-radial-gradient(circle,#0b0b0d 0 2px,#17171b 2px 3px),#0b0b0d;box-shadow:0 18px 40px rgba(0,0,0,.5);animation:pb-hv-spin var(--spin,2.6s) linear infinite;animation-play-state:paused}
.pb-hv .deck.on .rec{animation-play-state:running}
.pb-hv .rec::before{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 20deg,transparent 0 14%,rgba(255,255,255,.16) 20%,transparent 28% 64%,rgba(255,255,255,.12) 70%,transparent 78%)}
.pb-hv .lbl{position:absolute;left:34%;top:34%;width:32%;aspect-ratio:1;border-radius:50%;background:var(--lbl,var(--ac));display:grid;place-items:center;color:#fff;font:600 8px/1.2 "Geist Mono",monospace;letter-spacing:.1em;text-align:center;transition:background .5s}
.pb-hv .lbl::after{content:"";position:absolute;width:9%;aspect-ratio:1;border-radius:50%;background:var(--bg)}
.pb-hv .arm{position:absolute;right:2%;top:2%;width:42%;aspect-ratio:1;z-index:3;transform-origin:88% 12%;transform:rotate(var(--ar,-28deg));transition:transform 1s cubic-bezier(.3,.8,.3,1);pointer-events:none}
.pb-hv .deck.on .arm{--ar:2deg}
.pb-hv .play{margin-top:1.4em}
@keyframes pb-hv-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.pb-hv .rec{animation:none}.pb-hv .disc,.pb-hv .arm{transition:none}}
`;
const TRACKS = [["Salt Air", "3:42", 14], ["Harbour Lights", "4:05", 205], ["Slow Tide", "2:58", 260], ["Paper Boats", "5:11", 330], ["Last Ferry", "3:30", 160]] as const;

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-section-hero-vinyl", css);
  let o: Options = { ...defaults, ...options };
  const root = sectionRoot(host, "Album hero", "pb-hv");
  rt.onDestroy(() => root.remove());
  let cur = 0;

  function build() {
    applyTone(root, o.tone, o.accent);
    root.style.setProperty("--spin", `${o.rpm}s`);
    root.innerHTML = `<div class="grid"><div class="rv"><p class="mono muted">New record · 12" vinyl</p><h1 class="serif" style="margin-top:.5em">${esc(o.title)}</h1><p class="muted" style="margin-top:.8em">${esc(o.artist)}</p><div class="trk" role="list" aria-label="Tracks">${TRACKS.map((t, i) => `<button type="button" role="listitem" data-i="${i}" aria-current="${i === cur}"><span class="mono muted">${String(i + 1).padStart(2, "0")}</span><span>${t[0]}</span><span class="mono muted">${t[1]}</span></button>`).join("")}</div><button class="btn acc play" type="button" aria-pressed="${o.playing}">${o.playing ? "Pause" : "Play"} (visual only)</button></div><div class="deck rv ${o.playing ? "on out" : ""}"><div class="sleeve"><canvas data-pic="${210 + cur}:480:480"></canvas></div><div class="disc"><div class="rec"></div><div class="lbl" style="--lbl:hsl(${TRACKS[cur][2]} 75% 52%)"><span>SIDE A<br>${String(cur + 1).padStart(2, "0")}</span></div></div><svg class="arm" viewBox="0 0 100 100" aria-hidden="true"><circle cx="88" cy="12" r="9" fill="#2a2a30"/><circle cx="88" cy="12" r="4" fill="#6a6a72"/><path d="M88 12 L28 80" stroke="#c9c9d0" stroke-width="3" stroke-linecap="round"/><rect x="18" y="78" width="16" height="9" rx="2" transform="rotate(-48 26 82)" fill="#3a3a42"/></svg></div></div>`;
    fillPics(root);
    const deck = root.querySelector<HTMLElement>(".deck")!;
    const playBtn = root.querySelector<HTMLButtonElement>(".play")!;
    const set = (p: boolean) => {
      o.playing = p;
      deck.classList.toggle("on", p);
      deck.classList.toggle("out", p);
      playBtn.setAttribute("aria-pressed", String(p));
      playBtn.textContent = `${p ? "Pause" : "Play"} (visual only)`;
    };
    playBtn.onclick = () => set(!o.playing);
    deck.onclick = (e) => {
      if (e.target instanceof HTMLElement && e.target.closest(".sleeve")) set(!o.playing);
    };
    root.querySelectorAll<HTMLElement>(".trk button").forEach((b) => {
      b.onclick = () => {
        cur = Number(b.dataset.i);
        const wasPlaying = o.playing;
        build();
        if (wasPlaying) root.querySelector<HTMLElement>(".deck")!.classList.add("on", "out");
      };
    });
    reveal(rt, root);
  }
  build();

  return rt.handle<Options>({
    update(n) {
      o = { ...o, ...n };
      build();
    },
    replay() {
      cur = 0;
      build();
    },
  });
}
