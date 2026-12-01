/**
 * Realistic 3D page curl / page flip (WebGL2 fragment shader).
 * Drag the bottom-right corner of the page and it folds around a cylinder: the rolled part shows the back of the
 * sheet with shading and a highlight, the page beneath is revealed with a soft contact shadow. Let go past the
 * halfway mark and the page completes its turn. It also turns by itself.
 */
import { clamp, createRuntime, defaultsOf, ease, lerp, type Handle, type ParamDef } from "../_lib/runtime";
import { createShaderPass, hex3 } from "../_lib/gl";
import { photo } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "radius", label: "Curl radius", type: "range", min: 0.02, max: 0.16, step: 0.005, default: 0.07 },
  { key: "shadow", label: "Shadow", type: "range", min: 0, max: 1, step: 0.05, default: 0.7 },
  { key: "autoplay", label: "Turn by itself", type: "bool", default: true },
  { key: "speed", label: "Turn speed", type: "range", min: 0.4, max: 2.5, step: 0.05, default: 1 },
  { key: "hold", label: "Hold page (s)", type: "range", min: 0.5, max: 5, step: 0.1, default: 1.6 },
  { key: "paper", label: "Paper", type: "color", default: "#f6f1e4" },
  { key: "table", label: "Table", type: "color", default: "#8c7b66" },
];
export interface Options {
  radius: number;
  shadow: number;
  autoplay: boolean;
  speed: number;
  hold: number;
  paper: string;
  table: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = "";

const FRAG = `
uniform sampler2D uPage, uNext; uniform vec2 uP; uniform float uR, uShadow, uProg; uniform vec3 uTable, uPaper;
const float ASP = .72;
const float PI = 3.14159265;
bool inside(vec2 p){ return p.x>=0. && p.x<=ASP && p.y>=0. && p.y<=1.; }
vec3 pg(sampler2D t, vec2 p){ return texture(t, vec2(p.x/ASP, p.y)).rgb; }
void main(){
  float ph = uRes.y*.84; vec2 org = (uRes - vec2(ph*ASP, ph))*.5;
  vec2 x = (gl_FragCoord.xy - org)/ph;
  vec2 C = vec2(ASP, 0.);
  vec2 dv = C - uP; float L = max(length(dv), 1e-3); vec2 n = dv/L;
  float d = dot((C+uP)*.5, n);       // the fold line: perpendicular bisector of corner -> pointer
  float u = dot(x,n) - d;            // signed distance from the fold, positive on the folded side
  float R = max(uR, .005);
  // table with a soft drop shadow of the page
  float dist = length(max(abs(x - vec2(ASP*.5,.5) + vec2(-.012,.014)) - vec2(ASP*.5,.5), 0.));
  vec3 col = uTable * (1. - .5*uShadow*exp(-dist*18.));
  bool tongue = uProg > .001;
  if(inside(x)){
    col = pg(uNext, x);                                          // the next page, revealed beneath
    if(u > R) col *= 1. - uShadow*.45*exp(-(u-R)*9.);           // roll's shadow on it
  }
  if(u <= 0. && inside(x)){
    col = pg(uPage, x);                                          // the current page, still flat
    if(tongue) col *= 1. - uShadow*.38*exp(u*10.);
  }
  if(tongue){
    if(u <= 0.){
      vec2 pp = x + n*(PI*R - 2.*u);                            // flat part of the sheet lying back over itself
      if(inside(pp)) col = mix(uPaper*.97, pg(uPage,pp), .1) * (1. - .1*exp(u*6.));
    } else if(u <= R){
      float a = asin(clamp(u/R, 0., 1.));
      vec2 p2 = x + n*(R*(PI - a) - u);                         // underside of the roll (nearest the viewer)
      vec2 p1 = x + n*(R*a - u);                                // top side where nothing covers it
      if(inside(p2)){
        float sh = .6 + .4*smoothstep(0., 1., u/R);
        float spec = pow(max(0., 1. - abs(u/R - .55)*3.), 3.)*.28;
        col = mix(uPaper, pg(uPage,p2), .1)*sh + spec;
      } else if(inside(p1)){
        col = pg(uPage,p1)*(.5 + .5*(1. - u/R));
      }
    }
  }
  outColor = vec4(col, 1.);
}`;

const A = 0.72;
function makePage(n: number, paper: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 711;
  const x = c.getContext("2d")!;
  x.fillStyle = paper;
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = "#3a352c";
  x.font = "500 15px 'Geist Mono',ui-monospace,monospace";
  x.fillText(`PAGE ${String(n).padStart(2, "0")}`, 40, 58);
  x.font = "400 54px 'Instrument Serif',Georgia,serif";
  const heads = ["Field Notes", "Morning Light", "Quiet Machines", "Paper Weather", "Slow Maps", "Common Ground"];
  x.fillText(heads[n % heads.length], 40, 130);
  x.fillStyle = "rgba(58,53,44,.55)";
  for (let i = 0; i < 4; i++) x.fillRect(40, 160 + i * 20, 330 - ((i * 53 + n * 31) % 120), 6);
  x.drawImage(photo(n * 7 + 3, 432, 270), 40, 270);
  x.fillStyle = "rgba(58,53,44,.5)";
  for (let i = 0; i < 7; i++) x.fillRect(40, 570 + i * 18, 432 - ((i * 71 + n * 17) % 150), 5);
  return c;
}

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  let o: Options = { ...defaults, ...options };
  const cv = host.ownerDocument.createElement("canvas");
  cv.setAttribute("role", "img");
  cv.setAttribute("aria-label", "A paper page being turned. Drag the bottom-right corner to curl it.");
  cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab";
  host.appendChild(cv);
  rt.onDestroy(() => cv.remove());
  const pass = createShaderPass(cv, FRAG);
  if (!pass) {
    rt.fail("This effect needs WebGL 2, which is not available in this browser.");
    return rt.handle<Options>({});
  }
  rt.onDestroy(() => pass.dispose());

  let pages: HTMLCanvasElement[] = [];
  let idx = 0;
  let prog = 0; // 0 flat .. 1 fully turned
  let mode: "idle" | "auto" | "drag" | "settle" = "idle";
  let settleTo = 0;
  let wait = 0;
  const pos = { x: A, y: 0 };
  let W = 1;
  let H = 1;
  const bind = () => {
    pass.texture("uPage", pages[idx % pages.length]);
    pass.texture("uNext", pages[(idx + 1) % pages.length]);
  };
  function build() {
    pages = [1, 2, 3, 4].map((n) => makePage(n, o.paper));
    bind();
  }
  build();
  pass.uniform("uTable", hex3(o.table));
  pass.uniform("uPaper", hex3(o.paper));
  rt.resize((w, h) => {
    W = w;
    H = h;
    pass.size(w, h);
    rt.invalidate();
  });

  /** Pointer position in page space (page height = 1, origin bottom-left of the page). */
  const toPage = (e: PointerEvent) => {
    const b = cv.getBoundingClientRect();
    const ph = H * 0.84;
    const px = (e.clientX - b.left - (W - ph * A) / 2) / ph;
    const py = 1 - (e.clientY - b.top - (H - ph) / 2) / ph;
    return { x: px, y: py };
  };
  const synth = (k: number) => ({ x: A * (1 - 1.12 * k), y: 0.04 + 0.26 * Math.sin(k * Math.PI) });
  rt.on<PointerEvent>(cv, "pointerdown", (e) => {
    const p = toPage(e);
    if (p.x < A * 0.45) return; // grab only from the right half
    cv.setPointerCapture(e.pointerId);
    mode = "drag";
    cv.style.cursor = "grabbing";
    pos.x = p.x;
    pos.y = p.y;
  });
  rt.on<PointerEvent>(cv, "pointermove", (e) => {
    if (mode !== "drag") return;
    const p = toPage(e);
    pos.x = Math.min(A - 0.01, p.x);
    pos.y = clamp(p.y, -0.05, 0.6);
  });
  const release = () => {
    if (mode !== "drag") return;
    cv.style.cursor = "grab";
    mode = "settle";
    settleTo = prog > 0.45 ? 1 : 0;
  };
  rt.on(cv, "pointerup", release);
  rt.on(cv, "pointercancel", release);

  rt.raf((_t, dt) => {
    let P = { x: A - 0.0001, y: 0 };
    if (mode === "idle") {
      wait += dt;
      if (o.autoplay && !rt.reduced && wait > o.hold) {
        mode = "auto";
        prog = 0;
        wait = 0;
      }
    }
    if (mode === "auto") {
      prog = Math.min(1, prog + (dt * o.speed) / 2.6);
      P = synth(ease.inOut(prog));
      if (prog >= 1) {
        idx++;
        bind();
        prog = 0;
        mode = "idle";
      }
    } else if (mode === "drag") {
      P = pos;
      prog = clamp((A - pos.x) / (A * 1.1));
    } else if (mode === "settle") {
      prog = lerp(prog, settleTo, 1 - Math.exp(-dt * 7));
      P = synth(prog);
      if (Math.abs(prog - settleTo) < 0.004) {
        if (settleTo === 1) {
          idx++;
          bind();
        }
        prog = 0;
        mode = "idle";
        wait = 0;
      }
    }
    if (rt.reduced && mode === "idle") prog = 0;
    pass.uniform("uP", [P.x, P.y]);
    pass.uniform("uProg", prog > 0 ? Math.max(prog, 0.002) : 0);
    pass.uniform("uR", o.radius);
    pass.uniform("uShadow", o.shadow);
    pass.draw();
  });

  return rt.handle<Options>({
    update(n) {
      const rebuild = n.paper !== undefined;
      o = { ...o, ...n };
      pass.uniform("uTable", hex3(o.table));
      pass.uniform("uPaper", hex3(o.paper));
      if (rebuild) build();
      rt.invalidate();
    },
    replay() {
      mode = "auto";
      prog = 0;
      wait = 0;
    },
  });
}
