/**
 * Water caustics, ripples and text refraction (raw WebGL2 shader).
 * A moving height field (ambient swell + click / move ripples) refracts the sea-floor and the headline,
 * ridged domain-warped noise forms the caustic light network, and a specular term gives the surface body.
 * Original shader written for this library; no shader code was copied.
 */
import { createRuntime, defaultsOf, type Handle, type ParamDef } from "../_lib/runtime";
import { createShaderPass, hex3 } from "../_lib/gl";
import { photo, textCanvas } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "text", label: "Headline", type: "text", default: "Underwater" },
  { key: "caustics", label: "Caustic light", type: "range", min: 0, max: 2, step: 0.05, default: 1 },
  { key: "refraction", label: "Refraction", type: "range", min: 0, max: 2, step: 0.05, default: 1 },
  { key: "ripple", label: "Ripple strength", type: "range", min: 0, max: 2, step: 0.05, default: 1 },
  { key: "swell", label: "Ambient swell", type: "range", min: 0, max: 2, step: 0.05, default: 0.8 },
  { key: "scale", label: "Pattern scale", type: "range", min: 0.5, max: 3, step: 0.05, default: 1.3 },
  { key: "speed", label: "Speed", type: "range", min: 0, max: 2, step: 0.05, default: 0.8 },
  { key: "tint", label: "Water tint", type: "color", default: "#2a8fa8" },
  { key: "drops", label: "Rain drops", type: "bool", default: true },
];
export interface Options {
  text: string;
  caustics: number;
  refraction: number;
  ripple: number;
  swell: number;
  scale: number;
  speed: number;
  tint: string;
  drops: boolean;
}
export const defaults = defaultsOf<Options>(params);
export const css = "";

const N = 8;
const FRAG = `
uniform sampler2D uFloor; uniform sampler2D uText; uniform vec4 uRip[${N}];
uniform float uCaus, uRefr, uRipS, uSwell, uScale, uSpeed; uniform vec3 uTint;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<4;i++){ v+=a*noise(p); p=p*2.03+1.7; a*=.5; } return v; }
float height(vec2 p, float asp){
  float t = uTime*uSpeed;
  float s = sin(p.x*5.+t*1.3)*.5 + sin(p.y*7.-t*1.1+p.x*2.)*.35 + sin((p.x+p.y)*11.+t*1.9)*.15;
  float hh = s*.012*uSwell;
  for(int i=0;i<${N};i++){
    vec4 r = uRip[i]; float age = uTime - r.z;
    if(r.w <= 0. || age < 0. || age > 4.5) continue;
    float d = length((p - r.xy)*vec2(asp,1.));
    hh += sin(d*46. - age*9.) * exp(-d*4.5) * exp(-age*1.05) * r.w * .05 * uRipS;
  }
  return hh;
}
float caustic(vec2 p){
  float t = uTime*uSpeed*.35; vec2 q = p*uScale*3.;
  q += .6*vec2(fbm(q+t), fbm(q-t+4.));
  float a = fbm(q*1.4+vec2(t,-t)); float b = fbm(q*1.4-vec2(t*1.3,t)+9.);
  float r = 1. - abs(a-b)*2.6; return pow(clamp(r,0.,1.), 5.);
}
void main(){
  vec2 uv = vUv; float asp = uRes.x/uRes.y; float e = 1./uRes.y*1.5;
  float c0 = height(uv,asp), cx = height(uv+vec2(e,0.),asp), cy = height(uv+vec2(0.,e),asp);
  vec2 n = vec2(cx-c0, cy-c0)/e;
  vec2 off = n*.18*uRefr;
  vec2 fuv = clamp(uv + off*1.0, 0., 1.);
  vec3 floorC = texture(uFloor, fuv).rgb;
  float depth = .55 + .25*uv.y;
  vec3 water = mix(floorC, uTint*.85, .5) * mix(vec3(1.), uTint*1.3, .3);
  float cs = caustic(uv + off*.6) * uCaus;
  vec3 col = water*(.78+depth*.2) + vec3(.9,1.,.95)*cs*.55;
  vec4 tx = texture(uText, clamp(uv + off*2.2, 0., 1.));
  col = mix(col, vec3(.97,.99,1.)*(.9+cs*.15), tx.a*.92);
  vec3 N3 = normalize(vec3(-n*1.4, 1.)); vec3 L = normalize(vec3(-.4,.55,.75));
  float spec = pow(max(dot(reflect(-L,N3), vec3(0.,0.,1.)),0.), 40.);
  col += vec3(1.)*spec*.5*clamp(length(n)*3.,0.,1.);
  col *= 1. - .35*smoothstep(.55,1.2,length((uv-.5)*vec2(asp,1.)));
  outColor = vec4(col,1.);
}`;

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  let o: Options = { ...defaults, ...options };
  const cv = host.ownerDocument.createElement("canvas");
  cv.setAttribute("aria-hidden", "true");
  cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;cursor:crosshair";
  host.appendChild(cv);
  rt.onDestroy(() => cv.remove());
  const pass = createShaderPass(cv, FRAG);
  if (!pass) {
    rt.fail("This effect needs WebGL 2, which is not available in this browser.");
    return rt.handle<Options>({});
  }
  rt.onDestroy(() => pass.dispose());
  // sea-floor: a stylised photo, warmed up so the water tint reads
  pass.texture("uFloor", photo(4, 1024, 640));
  const sync = () => pass.texture("uText", textCanvas(o.text || " ", 1024, 400, { font: "Geist, Helvetica Neue, Arial, sans-serif", color: "#ffffff" }));
  sync();
  const rip = new Float32Array(N * 4);
  let ri = 0;
  const drop = (x: number, y: number, amp: number, t: number) => {
    rip.set([x, y, t, amp], ri * 4);
    ri = (ri + 1) % N;
  };
  let nextDrop = 1.2;
  let last = { x: 0.5, y: 0.5 };
  rt.resize((w, h) => {
    pass.size(w, h);
    rt.invalidate();
  });
  const pos = (e: PointerEvent) => {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: 1 - (e.clientY - r.top) / r.height };
  };
  rt.on<PointerEvent>(cv, "pointerdown", (e) => {
    const p = pos(e);
    drop(p.x, p.y, 1.6, rt.time());
    rt.invalidate();
  });
  rt.on<PointerEvent>(cv, "pointermove", (e) => {
    const p = pos(e);
    if (Math.hypot(p.x - last.x, p.y - last.y) > 0.07) {
      drop(p.x, p.y, 0.6, rt.time());
      last = p;
      rt.invalidate();
    }
  });

  rt.raf((t) => {
    if (o.drops && !rt.reduced && t > nextDrop) {
      drop(0.1 + Math.random() * 0.8, 0.15 + Math.random() * 0.7, 0.9 + Math.random() * 0.6, t);
      nextDrop = t + 1.6 + Math.random() * 1.6;
    }
    if (rt.reduced && !rip[3]) drop(0.5, 0.5, 1, 0.2);
    pass.uniform("uRip", Array.from(rip));
    pass.uniform("uCaus", o.caustics);
    pass.uniform("uRefr", o.refraction);
    pass.uniform("uRipS", o.ripple);
    pass.uniform("uSwell", o.swell);
    pass.uniform("uScale", o.scale);
    pass.uniform("uSpeed", o.speed);
    pass.uniform("uTint", hex3(o.tint));
    pass.draw(t);
  });

  return rt.handle<Options>({
    update(n) {
      o = { ...o, ...n };
      if (n.text !== undefined) sync();
    },
    replay() {
      rip.fill(0);
      nextDrop = 0.4;
    },
  });
}
