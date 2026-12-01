/**
 * WebGL image displacement (raw WebGL2 fragment shader, no libraries).
 * Pointer motion pushes a liquid ripple through the picture; images swap with one of three transitions:
 * `liquid` (cross-fade under ripple), `dissolve` (noise-driven displacement wipe) or `radial` (radial blur zoom).
 * Click to jump to the next image.
 */
import { createRuntime, defaultsOf, ease, lerp, type Handle, type ParamDef } from "../_lib/runtime";
import { createShaderPass } from "../_lib/gl";
import { resolveImages } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "mode", label: "Transition", type: "select", options: ["liquid", "dissolve", "radial"], default: "dissolve" },
  { key: "strength", label: "Displacement", type: "range", min: 0, max: 2, step: 0.05, default: 1 },
  { key: "split", label: "RGB split", type: "range", min: 0, max: 1, step: 0.05, default: 0.35 },
  { key: "interval", label: "Seconds per image", type: "range", min: 2, max: 10, step: 0.5, default: 4.5 },
  { key: "duration", label: "Transition seconds", type: "range", min: 0.4, max: 2.5, step: 0.1, default: 1.3 },
  { key: "count", label: "Images", type: "range", min: 2, max: 8, step: 1, default: 4 },
];
export interface Options {
  mode: "liquid" | "dissolve" | "radial";
  strength: number;
  split: number;
  interval: number;
  duration: number;
  count: number;
  images?: string[];
}
export const defaults = defaultsOf<Options>(params);
export const css = "";

const FRAG = `
uniform sampler2D uA; uniform sampler2D uB;
uniform vec2 uMouse; uniform vec2 uImg;
uniform float uMix, uStr, uMode, uVel, uSplit;
vec2 cover(vec2 uv){ float ra=uRes.x/uRes.y, ri=uImg.x/uImg.y; vec2 s = ra>ri ? vec2(1., ri/ra) : vec2(ra/ri, 1.); return (uv-.5)*s+.5; }
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<4;i++){ v+=a*noise(p); p*=2.; a*=.5; } return v; }
vec3 pick(vec2 uv, float k){ vec2 c = clamp(cover(uv), 0., 1.); return mix(texture(uA, c).rgb, texture(uB, c).rgb, k); }
void main(){
  vec2 uv = vUv; float asp = uRes.x/uRes.y;
  vec2 p = (uv-uMouse)*vec2(asp,1.); float d = length(p);
  float fall = exp(-d*3.2)*(.25+uVel);
  vec2 dir = p/(d+1e-4);
  vec2 off = dir*sin(d*34.-uTime*5.)*.02*uStr*fall + (vec2(fbm(uv*3.+uTime*.25), fbm(uv*3.+9.-uTime*.25))-.5)*.035*uStr*fall;
  float k = uMix; vec3 col;
  if(uMode < .5){
    float m = smoothstep(.0,1.,k);
    vec2 o = off*(1.+sin(k*3.14159)*2.5);
    col = vec3(pick(uv+o*(1.+uSplit),m).r, pick(uv+o,m).g, pick(uv+o*(1.-uSplit),m).b);
  } else if(uMode < 1.5){
    float n = fbm(uv*3.2+vec2(.0,uTime*.08));
    float t = k*1.7 - (n*.6 + uv.x*.4);
    float m = smoothstep(.0,.2,t);
    float amt = sin(clamp(k,0.,1.)*3.14159)*.22*uStr;
    vec2 g = vec2(n-.5, fbm(uv*3.2+7.)-.5)*amt;
    vec2 o = off + g;
    col = vec3(pick(uv+o*(1.+uSplit),m).r, pick(uv+o,m).g, pick(uv+o*(1.-uSplit),m).b);
  } else {
    float amt = sin(clamp(k,0.,1.)*3.14159)*.16*uStr; float m = smoothstep(.35,.65,k);
    vec2 c = vec2(.5) + (uMouse-.5)*.4; vec3 acc = vec3(0.);
    for(int i=0;i<14;i++){ float s = float(i)/13.; acc += pick(uv+off + (c-uv)*s*amt, m); }
    col = acc/14.;
  }
  col += (h(uv*uRes+uTime)-.5)*.02;
  outColor = vec4(col, 1.);
}`;

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  let o: Options = { ...defaults, ...options };
  const cv = host.ownerDocument.createElement("canvas");
  cv.setAttribute("aria-hidden", "true");
  cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;cursor:pointer";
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
  let mix = 0;
  let animating = false;
  let wait = 0;
  const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, vel: 0 };
  const size = { w: 1, h: 1 };
  let gen = 0;

  const dims = (s: TexImageSource) => [(s as HTMLCanvasElement).width || (s as HTMLImageElement).naturalWidth || 640, (s as HTMLCanvasElement).height || (s as HTMLImageElement).naturalHeight || 420];
  async function load() {
    const mine = ++gen;
    const r = await resolveImages(o.images, o.count, 960, 640, 5);
    if (mine !== gen) return;
    imgs = r;
    idx = 0;
    mix = 0;
    animating = false;
    bind();
    rt.invalidate();
  }
  function bind() {
    pass!.texture("uA", imgs[idx % imgs.length]);
    pass!.texture("uB", imgs[(idx + 1) % imgs.length]);
    const [w, h] = dims(imgs[idx % imgs.length]);
    pass!.uniform("uImg", [w, h]);
  }
  void load();
  rt.resize((w, h) => {
    size.w = w;
    size.h = h;
    pass.size(w, h);
    rt.invalidate();
  });
  rt.on<PointerEvent>(cv, "pointermove", (e) => {
    const r = cv.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width;
    const ny = 1 - (e.clientY - r.top) / r.height;
    mouse.vel = Math.min(1.5, mouse.vel + Math.hypot(nx - mouse.tx, ny - mouse.ty) * 6);
    mouse.tx = nx;
    mouse.ty = ny;
    rt.invalidate();
  });
  const next = () => {
    if (animating || imgs.length < 2) return;
    animating = true;
    mix = 0;
  };
  rt.on(cv, "click", next);

  rt.raf((t, dt) => {
    if (!imgs.length) return;
    mouse.x = lerp(mouse.x, mouse.tx, 1 - Math.exp(-dt * 8));
    mouse.y = lerp(mouse.y, mouse.ty, 1 - Math.exp(-dt * 8));
    mouse.vel *= Math.exp(-dt * 2.2);
    wait += dt;
    if (!animating && wait > o.interval && !rt.reduced) {
      wait = 0;
      next();
    }
    let k = 0;
    if (animating) {
      mix += dt / Math.max(0.2, o.duration);
      k = ease.inOut(Math.min(1, mix));
      if (mix >= 1) {
        animating = false;
        idx++;
        mix = 0;
        k = 0;
        bind();
        wait = 0;
      }
    }
    pass.uniform("uMix", k);
    pass.uniform("uMode", o.mode === "liquid" ? 0 : o.mode === "dissolve" ? 1 : 2);
    pass.uniform("uStr", o.strength);
    pass.uniform("uSplit", o.split * 0.8);
    pass.uniform("uVel", mouse.vel + (rt.reduced ? 0 : 0.12));
    pass.uniform("uMouse", [mouse.x, mouse.y]);
    pass.draw(t);
  });

  return rt.handle<Options>({
    update(n) {
      const reload = n.count !== undefined || n.images !== undefined;
      o = { ...o, ...n };
      if (reload) void load();
    },
    replay() {
      idx = 0;
      mix = 0;
      animating = false;
      wait = 0;
      if (imgs.length) bind();
    },
  });
}
