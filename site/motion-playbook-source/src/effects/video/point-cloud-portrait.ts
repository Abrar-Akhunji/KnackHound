/**
 * Point-cloud portrait with dispersion and reconstruction (Three.js Points + ShaderMaterial).
 * A generated portrait is sampled into thousands of points. In "cycle" mode the portrait forms, holds, blows apart
 * and re-forms; in "pointer" mode the cursor scatters nearby points which spring back; "formed" keeps it assembled.
 */
import { clamp, createRuntime, defaultsOf, ease, type Handle, type ParamDef } from "../_lib/runtime";
import { createStage3D, THREE } from "../_lib/three";
import { portrait, rng } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "mode", label: "Mode", type: "select", options: ["cycle", "pointer", "formed"], default: "cycle" },
  { key: "density", label: "Density (points across)", type: "range", min: 40, max: 160, step: 4, default: 120 },
  { key: "size", label: "Point size", type: "range", min: 1, max: 6, step: 0.1, default: 2.6 },
  { key: "spread", label: "Dispersion", type: "range", min: 0.5, max: 4, step: 0.1, default: 2 },
  { key: "depth", label: "Depth relief", type: "range", min: 0, max: 1.5, step: 0.05, default: 0.6 },
  { key: "hold", label: "Hold formed (s)", type: "range", min: 0.5, max: 5, step: 0.1, default: 2.2 },
  { key: "colorA", label: "Shadow colour", type: "color", default: "#3b6cff" },
  { key: "colorB", label: "Light colour", type: "color", default: "#ffd9b0" },
  { key: "background", label: "Background", type: "color", default: "#07080d" },
];
export interface Options {
  mode: "cycle" | "pointer" | "formed";
  density: number;
  size: number;
  spread: number;
  depth: number;
  hold: number;
  colorA: string;
  colorB: string;
  background: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = "";

const VERT = `
attribute vec3 aRand; attribute float aLum;
uniform float uMix, uSize, uSpread, uTime, uPx; uniform vec3 uPtr; uniform float uPtrR;
varying float vLum; varying float vA;
void main(){
  vec3 p = position;
  float m = uMix;
  vec3 drift = (aRand - .5) * 2.;
  // dispersion: points fly out along their own direction and swirl a little
  float s = m * uSpread;
  p += drift * s * (.6 + aRand.z);
  p.xy += vec2(sin(uTime*.7 + aRand.x*6.28), cos(uTime*.6 + aRand.y*6.28)) * (.04 + m*.25) * (aRand.z+.3);
  // pointer repulsion in the portrait plane
  vec2 d = p.xy - uPtr.xy; float L = length(d);
  float f = smoothstep(uPtrR, 0., L) * uPtr.z;
  p.xy += normalize(d + 1e-4) * f * .9; p.z += f * .8;
  vec4 mv = modelViewMatrix * vec4(p,1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * uPx / -mv.z * (.7 + aRand.z*.6) * (1. + m*.4); // uPx converts world units at distance 1 to pixels
  vLum = aLum; vA = 1. - m*.25;
}`;
const FRAG = `
uniform vec3 uA, uB; varying float vLum; varying float vA;
void main(){
  vec2 c = gl_PointCoord - .5; float r = length(c); if(r>.5) discard;
  float a = smoothstep(.5,.2,r) * vA;
  gl_FragColor = vec4(mix(uA,uB,vLum), a);
}`;

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  let o: Options = { ...defaults, ...options };
  host.style.background = o.background;
  const st = createStage3D(rt, host, { fov: 28, z: 8.6, alpha: false, background: o.background });
  if (!st) return rt.handle<Options>({});
  const S = st;
  let pts: THREE.Points | null = null;
  let mat: THREE.ShaderMaterial | null = null;
  const ptr = new THREE.Vector3(0, 0, 0);
  let mix = 0;
  let clock = 0;
  let burst = 0;

  /** Pixels covered by one world unit at distance 1 from the camera, times the point scale. */
  const sizePx = (h: number) => (S.renderer.getPixelRatio() * h) / (2 * Math.tan((S.camera.fov * Math.PI) / 360)) * 0.0105;
  const dispose = () => {
    if (!pts) return;
    S.scene.remove(pts);
    pts.geometry.dispose();
    mat?.dispose();
    pts = null;
  };
  function build() {
    dispose();
    const src = portrait(360, 450, 28);
    const n = o.density;
    const w = n;
    const h = Math.round((n * src.height) / src.width);
    const c = host.ownerDocument.createElement("canvas");
    c.width = w;
    c.height = h;
    const x = c.getContext("2d", { willReadFrequently: true })!;
    x.drawImage(src, 0, 0, w, h);
    const px = x.getImageData(0, 0, w, h).data;
    const pos: number[] = [];
    const rnd: number[] = [];
    const lum: number[] = [];
    const r = rng(5);
    const sc = 3.4 / h; // portrait is 3.4 units tall
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const k = (j * w + i) * 4;
        const L = (px[k] * 0.3 + px[k + 1] * 0.59 + px[k + 2] * 0.11) / 255;
        // keep the face and clothes, thin out the flat background so the figure stands out
        const edge = Math.abs(i / w - 0.5) * 2;
        if (L > 0.78 && edge > 0.35 && r() > 0.12) continue;
        pos.push((i - w / 2) * sc, (h / 2 - j) * sc, (L - 0.5) * o.depth);
        rnd.push(r(), r(), r());
        lum.push(L);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("aRand", new THREE.Float32BufferAttribute(rnd, 3));
    g.setAttribute("aLum", new THREE.Float32BufferAttribute(lum, 1));
    mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uMix: { value: 0 },
        uSize: { value: o.size },
        uSpread: { value: o.spread },
        uTime: { value: 0 },
        uPx: { value: S.renderer.getPixelRatio() * 120 },
        uPtr: { value: ptr },
        uPtrR: { value: 0.9 },
        uA: { value: new THREE.Color(o.colorA) },
        uB: { value: new THREE.Color(o.colorB) },
      },
    });
    mat.uniforms.uPx.value = sizePx(S.size().h);
    pts = new THREE.Points(g, mat);
    S.scene.add(pts);
    rt.invalidate();
  }
  build();
  S.onResize((_w, h) => {
    if (mat) mat.uniforms.uPx.value = sizePx(h);
  });
  rt.on(host, "pointerdown", () => (burst = 1));

  rt.raf((_t, dt) => {
    clock += dt;
    if (!mat || !pts) return;
    if (o.mode === "cycle") {
      const form = 1.9;
      const out = 1.5;
      const period = o.hold + out + form + 0.2;
      const c = rt.reduced ? o.hold * 0.5 : clock % period;
      if (c < o.hold) mix = 0;
      else if (c < o.hold + out) mix = ease.out((c - o.hold) / out);
      else mix = 1 - ease.inOut(clamp((c - o.hold - out) / form));
    } else mix += (0 - mix) * (1 - Math.exp(-dt * 4));
    if (burst > 0) {
      mix = Math.max(mix, burst);
      burst = Math.max(0, burst - dt * 0.8);
    }
    // pointer in the portrait plane (z = 0)
    const v = new THREE.Vector3(S.pointer.x, S.pointer.y, 0.5).unproject(S.camera);
    const dir = v.sub(S.camera.position).normalize();
    const tpt = S.camera.position.clone().add(dir.multiplyScalar(-S.camera.position.z / dir.z));
    ptr.set(tpt.x, tpt.y, o.mode === "pointer" && S.pointer.inside ? 1 : 0);
    mat.uniforms.uMix.value = mix;
    mat.uniforms.uTime.value = clock;
    pts.rotation.y = S.pointer.x * 0.25;
    pts.rotation.x = -S.pointer.y * 0.12;
    S.render(dt);
  });

  return rt.handle<Options>({
    update(n) {
      const rebuild = n.density !== undefined || n.depth !== undefined || n.colorA !== undefined || n.colorB !== undefined;
      o = { ...o, ...n };
      host.style.background = o.background;
      (S.scene.background as THREE.Color).set(o.background);
      if (mat) {
        mat.uniforms.uSize.value = o.size;
        mat.uniforms.uSpread.value = o.spread;
      }
      if (rebuild) build();
    },
    replay() {
      clock = 0;
      mix = 0;
      burst = 1;
    },
  });
}
