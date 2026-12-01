/**
 * Radial tunnel zoom, eye-portal and infinite-zoom transitions (WebGL2 fragment shader).
 *  tunnel   - a picture wrapped around a rushing tube you fly down
 *  portal   - an eye-shaped lid opens on the next scene and swallows the frame
 *  infinite - a picture that contains a smaller copy of itself, zoomed forever (Droste loop)
 */
import { clamp, createRuntime, defaultsOf, ease, type Handle, type ParamDef } from "../_lib/runtime";
import { createShaderPass, hex3 } from "../_lib/gl";
import { resolveImages } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "mode", label: "Transition", type: "select", options: ["tunnel", "portal", "infinite"], default: "tunnel" },
  { key: "speed", label: "Speed", type: "range", min: 0.2, max: 3, step: 0.05, default: 1 },
  { key: "swirl", label: "Swirl (tunnel)", type: "range", min: 0, max: 2, step: 0.05, default: 0.6 },
  { key: "hold", label: "Hold (s, portal)", type: "range", min: 0.5, max: 4, step: 0.1, default: 1.6 },
  { key: "tint", label: "Depth tint", type: "color", default: "#0b0a14" },
];
export interface Options {
  mode: "tunnel" | "portal" | "infinite";
  speed: number;
  swirl: number;
  hold: number;
  tint: string;
  /** Optional image URLs (2 or more). Defaults to generated pictures. */
  images?: string[];
}
export const defaults = defaultsOf<Options>(params);
export const css = "";

const FRAG = `
uniform sampler2D uA, uB; uniform float uMode, uT, uSwirl, uProg; uniform vec2 uC; uniform vec3 uTint;
vec2 mir(vec2 u){ return abs(fract(u*.5)*2.-1.); }
void main(){
  float asp = uRes.x/uRes.y;
  vec2 p = (vUv-.5-uC*.12)*vec2(asp,1.);
  vec3 col;
  if(uMode<.5){
    float r = length(p), a = atan(p.y,p.x);
    float z = 1./(r+.06);
    vec2 uv = vec2(a/3.14159 + uSwirl*(uT*.06 + z*.045), z*.3 + uT*.5);
    col = texture(uA, mir(uv)).rgb;
    col *= .78 + .22*sin(z*5. - uT*3.);
    col = mix(uTint, col, smoothstep(.015,.42,r));
    col += pow(max(0.,1.-r*2.2),3.)*.35;
  } else if(uMode<1.5){
    float o = uProg*uProg*3.2;
    float w = .7 + o*.9;
    float eye = o*.5*pow(max(0.,1.-pow(abs(p.x)/w,2.)),.75);
    float inside = smoothstep(.004,-.004,abs(p.y)-eye);
    vec2 ub = p/(1.+.7*(1.-uProg))*vec2(1./asp,1.)+.5;
    vec2 ua = p*(1.-.3*uProg)*vec2(1./asp,1.)+.5;
    vec3 A = texture(uA, clamp(ua,0.,1.)).rgb, B = texture(uB, clamp(ub,0.,1.)).rgb;
    float rim = smoothstep(.0,.05,eye-abs(p.y));
    col = mix(A*(1.-.45*uProg), B*(.55+.45*rim), inside);
    col = mix(col, uTint, (1.-smoothstep(0.,.03,abs(abs(p.y)-eye)))*.8*step(.001,eye)*(1.-step(.99,uProg)));
  } else {
    // Droste loop: the picture holds a smaller copy of itself in its middle half.
    // One cycle zooms by 2x, which is exactly the scale of the nested copy, so the loop is seamless.
    float z = exp2(fract(uT*.1));
    vec2 v = (vUv-.5-uC*.12)/z;
    for(int i=0;i<7;i++){ if(max(abs(v.x),abs(v.y))<.25) v*=2.; else break; }
    col = texture(uA, clamp(v+.5,0.,1.)).rgb;
    float frame = smoothstep(.014,.0,max(abs(v.x),abs(v.y))-.25);
    col = mix(col, vec3(1.), frame*.9);
  }
  outColor = vec4(col,1.);
}`;

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  let o: Options = { ...defaults, ...options };
  const cv = host.ownerDocument.createElement("canvas");
  cv.setAttribute("aria-hidden", "true");
  cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y";
  host.appendChild(cv);
  rt.onDestroy(() => cv.remove());
  const pass = createShaderPass(cv, FRAG);
  if (!pass) {
    rt.fail("This effect needs WebGL 2, which is not available in this browser.");
    return rt.handle<Options>({});
  }
  rt.onDestroy(() => pass.dispose());
  let imgs: TexImageSource[] = [];
  let idx = 0;
  let clock = 0;
  let cyc = 0;
  const c = { x: 0, y: 0, tx: 0, ty: 0 };
  let gen = 0;
  const bind = () => {
    if (!imgs.length) return;
    pass.texture("uA", imgs[idx % imgs.length]);
    pass.texture("uB", imgs[(idx + 1) % imgs.length]);
  };
  async function load() {
    const mine = ++gen;
    const r = await resolveImages(o.images, 3, 1024, 640, 80);
    if (mine !== gen) return;
    imgs = r;
    bind();
    rt.invalidate();
  }
  void load();
  rt.resize((w, h) => {
    pass.size(w, h);
    rt.invalidate();
  });
  rt.on<PointerEvent>(cv, "pointermove", (e) => {
    const b = cv.getBoundingClientRect();
    c.tx = ((e.clientX - b.left) / b.width - 0.5) * 2;
    c.ty = -((e.clientY - b.top) / b.height - 0.5) * 2;
  });
  rt.on(cv, "pointerleave", () => (c.tx = c.ty = 0));
  const tint = () => pass.uniform("uTint", hex3(o.tint));
  tint();

  rt.raf((_t, dt) => {
    clock += dt * o.speed;
    c.x += (c.tx - c.x) * 0.06;
    c.y += (c.ty - c.y) * 0.06;
    pass.uniform("uMode", o.mode === "tunnel" ? 0 : o.mode === "portal" ? 1 : 2);
    pass.uniform("uT", rt.reduced ? 3.2 : clock);
    pass.uniform("uSwirl", o.swirl);
    pass.uniform("uC", [c.x, c.y]);
    // portal cycle: closed -> open (1.4s) -> hold the new scene -> swap and start again
    const open = 1.4 / Math.max(0.2, o.speed);
    const hold = o.hold;
    const period = open + hold;
    let prog = 0.55;
    if (!rt.reduced) {
      cyc += dt;
      if (cyc >= period) {
        cyc -= period;
        idx++;
        bind();
      }
      prog = ease.inOut(clamp(cyc / open));
    }
    pass.uniform("uProg", prog);
    pass.draw(clock);
  });

  return rt.handle<Options>({
    update(n) {
      const reload = n.images !== undefined;
      o = { ...o, ...n };
      tint();
      if (reload) void load();
    },
    replay() {
      cyc = 0;
      clock = 0;
      idx = 0;
      bind();
    },
  });
}
