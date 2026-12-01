/**
 * Floating product tumble with optional duotone rendering (Three.js).
 * A generated product (can, cube or gem) tumbles on all three axes, floats on a sine bob and leans toward the
 * pointer. Duotone mode replaces the shading with a two-colour posterised ramp (a custom ShaderMaterial).
 */
import { createRuntime, defaultsOf, lerp, type Handle, type ParamDef } from "../_lib/runtime";
import { createStage3D, THREE } from "../_lib/three";
import { textCanvas } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "shape", label: "Product", type: "select", options: ["can", "cube", "gem"], default: "can" },
  { key: "motion", label: "Motion", type: "select", options: ["tumble", "turntable", "float"], default: "tumble" },
  { key: "duotone", label: "Duotone render", type: "bool", default: false },
  { key: "speed", label: "Speed", type: "range", min: 0, max: 2, step: 0.05, default: 1 },
  { key: "bob", label: "Float height", type: "range", min: 0, max: 1, step: 0.05, default: 0.5 },
  { key: "label", label: "Label text", type: "text", default: "SQUEEZE" },
  { key: "colorA", label: "Shadow / body", type: "color", default: "#e2582d" },
  { key: "colorB", label: "Light / label", type: "color", default: "#f6e7c8" },
  { key: "background", label: "Background", type: "color", default: "#f0b84b" },
];
export interface Options {
  shape: "can" | "cube" | "gem";
  motion: "tumble" | "turntable" | "float";
  duotone: boolean;
  speed: number;
  bob: number;
  label: string;
  colorA: string;
  colorB: string;
  background: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = "";

const VERT = `varying vec3 vN; varying vec2 vUv; void main(){ vN = normalize(normalMatrix*normal); vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const FRAG = `uniform sampler2D uMap; uniform vec3 uA, uB; varying vec3 vN; varying vec2 vUv;
void main(){ float l = dot(normalize(vN), normalize(vec3(.5,.8,.7)))*.5+.5; float tx = dot(texture2D(uMap,vUv).rgb, vec3(.3,.59,.11));
  float v = clamp(l*.85 + (tx-.5)*.5, 0., 1.); float band = floor(v*4.)/4.; v = mix(band, v, .18);
  gl_FragColor = vec4(mix(uA,uB,v), 1.); }`;

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  let o: Options = { ...defaults, ...options };
  host.style.background = o.background;
  const st = createStage3D(rt, host, { fov: 30, z: 9, alpha: false, background: o.background });
  if (!st) return rt.handle<Options>({});
  st.scene.add(new THREE.HemisphereLight(0xffffff, 0x886644, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(3, 5, 4);
  st.scene.add(key);
  const group = new THREE.Group();
  st.scene.add(group);
  let obj: THREE.Object3D | null = null;
  let tex: THREE.Texture | null = null;
  let mats: THREE.Material[] = [];
  let burst = 0;
  const rot = new THREE.Vector3(0.4, 0.2, 0.1);
  const vel = new THREE.Vector3(0.5, 0.8, 0.3);

  const dispose = () => {
    if (!obj) return;
    group.remove(obj);
    obj.traverse((c) => (c as THREE.Mesh).geometry?.dispose?.());
    mats.forEach((m) => m.dispose());
    tex?.dispose();
    mats = [];
  };
  function build() {
    dispose();
    const label = textCanvas(o.label || " ", 512, 400, { font: "Geist, Arial Black, sans-serif", color: o.colorB, bg: o.colorA });
    tex = st!.texture(label);
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.x = o.shape === "can" ? 2 : 1; // the label appears twice around the can so it is always facing someone
    const mk = (map: THREE.Texture | null, color: string) =>
      o.duotone
        ? new THREE.ShaderMaterial({ uniforms: { uMap: { value: tex }, uA: { value: new THREE.Color(o.colorA) }, uB: { value: new THREE.Color(o.colorB) } }, vertexShader: VERT, fragmentShader: FRAG })
        : new THREE.MeshStandardMaterial({ map, color, roughness: 0.35, metalness: 0.25 });
    const body = mk(tex, "#ffffff");
    const metal = o.duotone ? mk(null, "") : new THREE.MeshStandardMaterial({ color: "#d9dde0", roughness: 0.25, metalness: 0.9 });
    mats = [body, metal];
    if (o.shape === "can") {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 2.2, 48, 1, true), body));
      const cap = new THREE.CylinderGeometry(0.9, 0.78, 0.18, 48);
      const top = new THREE.Mesh(cap, metal);
      top.position.y = 1.19;
      const bot = new THREE.Mesh(cap, metal);
      bot.position.y = -1.19;
      bot.rotation.x = Math.PI;
      g.add(top, bot);
      obj = g;
    } else if (o.shape === "cube") obj = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.7, 1.7), body);
    else obj = new THREE.Mesh(new THREE.IcosahedronGeometry(1.35, 0), body);
    group.add(obj);
    rt.invalidate();
  }
  build();
  rt.on(host, "pointerdown", () => (burst = 1));

  rt.raf((t, dt) => {
    const sp = o.speed;
    if (burst > 0) {
      vel.addScalar(burst * 4);
      burst = 0;
    }
    vel.x = lerp(vel.x, 0.5, 1 - Math.exp(-dt * 0.8));
    vel.y = lerp(vel.y, 0.8, 1 - Math.exp(-dt * 0.8));
    vel.z = lerp(vel.z, 0.3, 1 - Math.exp(-dt * 0.8));
    if (o.motion === "tumble") rot.addScaledVector(vel, dt * sp);
    else if (o.motion === "turntable") rot.set(0.25, rot.y + dt * sp * 0.9, 0);
    else rot.set(0.2 + Math.sin(t * 0.6 * sp) * 0.25, Math.sin(t * 0.4 * sp) * 0.7, Math.sin(t * 0.5 * sp) * 0.15);
    group.rotation.set(rot.x + st.pointer.y * -0.25, rot.y + st.pointer.x * 0.35, rot.z);
    group.position.y = Math.sin(t * 1.3 * Math.max(0.3, sp)) * 0.35 * o.bob;
    group.position.x = lerp(group.position.x, st.pointer.x * 0.5, 0.06);
    st.render(dt);
  });

  return rt.handle<Options>({
    update(n) {
      const rebuild = n.shape !== undefined || n.duotone !== undefined || n.label !== undefined || n.colorA !== undefined || n.colorB !== undefined;
      o = { ...o, ...n };
      host.style.background = o.background;
      (st.scene.background as THREE.Color).set(o.background);
      if (rebuild) build();
    },
    replay() {
      rot.set(0.4, 0.2, 0.1);
      burst = 1;
    },
  });
}
