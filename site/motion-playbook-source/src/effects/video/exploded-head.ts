/**
 * Interactive exploded head reveal (Three.js, original low-poly head built from primitives).
 * The head splits along its natural parts (cranium, jaw, nose, ears, eyes, brain, neck) and floats apart,
 * revealing a wireframe brain and a gear ring inside. Move the pointer to orbit; the explosion follows
 * the pointer's height, loops by itself, or toggles on click.
 */
import { clamp, createRuntime, defaultsOf, ease, lerp, type Handle, type ParamDef } from "../_lib/runtime";
import { createStage3D, THREE } from "../_lib/three";

export const params: ParamDef[] = [
  { key: "mode", label: "Explode by", type: "select", options: ["auto", "pointer", "click"], default: "auto" },
  { key: "distance", label: "Distance", type: "range", min: 0.4, max: 2, step: 0.05, default: 1.1 },
  { key: "labels", label: "Part labels", type: "bool", default: true },
  { key: "spin", label: "Idle sway", type: "range", min: 0, max: 1, step: 0.05, default: 0.5 },
  { key: "skin", label: "Shell colour", type: "color", default: "#e9d3bd" },
  { key: "accent", label: "Inner colour", type: "color", default: "#e2582d" },
  { key: "background", label: "Background", type: "color", default: "#17181a" },
];
export interface Options {
  mode: "auto" | "pointer" | "click";
  distance: number;
  labels: boolean;
  spin: number;
  skin: string;
  accent: string;
  background: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = `.pb-hd-l{position:absolute;left:0;top:0;transform:translate(-50%,-50%);font:500 10px/1 "Geist Mono",ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase;color:#f2efe6;background:rgba(0,0,0,.55);padding:4px 7px;border-radius:99px;pointer-events:none;white-space:nowrap;transition:opacity .25s}`;

interface Part { name: string; obj: THREE.Object3D; home: THREE.Vector3; dir: THREE.Vector3; label: HTMLElement; inner?: boolean }

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  rt.style("pb-exploded-head", css);
  let o: Options = { ...defaults, ...options };
  host.style.background = o.background;
  const st = createStage3D(rt, host, { fov: 32, z: 8.5, alpha: false, background: o.background });
  if (!st) return rt.handle<Options>({});
  const { scene, camera, pointer } = st;
  scene.add(new THREE.AmbientLight(0xffffff, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(3, 4, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffb48a, 1.2);
  rim.position.set(-4, 1, -3);
  scene.add(rim);

  const root = new THREE.Group();
  scene.add(root);
  const shell = new THREE.MeshStandardMaterial({ color: o.skin, roughness: 0.62, flatShading: true });
  const inner = new THREE.MeshStandardMaterial({ color: o.accent, roughness: 0.4, emissive: o.accent, emissiveIntensity: 0.35, flatShading: true });
  const wire = new THREE.MeshBasicMaterial({ color: o.accent, wireframe: true });
  const white = new THREE.MeshStandardMaterial({ color: "#fbfaf6", roughness: 0.3 });
  const dark = new THREE.MeshStandardMaterial({ color: "#16130f", roughness: 0.4 });
  const parts: Part[] = [];
  const labelEls: HTMLElement[] = [];
  const add = (name: string, obj: THREE.Object3D, dir: [number, number, number], isInner = false) => {
    const label = host.ownerDocument.createElement("span");
    label.className = "pb-hd-l";
    label.textContent = name;
    label.style.opacity = "0";
    host.appendChild(label);
    labelEls.push(label);
    root.add(obj);
    parts.push({ name, obj, home: obj.position.clone(), dir: new THREE.Vector3(...dir).normalize(), label, inner: isInner });
  };
  const sph = (r: number, ws: number, hs: number, ps: number, pl: number, ts: number, tl: number) => new THREE.SphereGeometry(r, ws, hs, ps, pl, ts, tl);
  const cran = new THREE.Mesh(sph(1, 28, 20, 0, Math.PI * 2, 0, 1.95), shell);
  cran.scale.set(0.9, 1.05, 1);
  cran.position.y = 0.1;
  add("Cranium", cran, [0, 1, -0.2]);
  const jaw = new THREE.Mesh(sph(1, 24, 14, 0, Math.PI * 2, 1.95, 1.2), shell);
  jaw.scale.set(0.9, 1.05, 1);
  jaw.position.y = 0.1;
  add("Jaw", jaw, [0, -1, 0.5]);
  const brain = new THREE.Group();
  brain.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.58, 1), inner), new THREE.Mesh(new THREE.IcosahedronGeometry(0.64, 2), wire));
  brain.position.set(0, 0.38, -0.05);
  add("Brain", brain, [0, 0.35, -1], true);
  const gear = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 28), inner);
  gear.rotation.x = Math.PI / 2;
  gear.position.set(0, 0.18, 0);
  add("Mind ring", gear, [0, 0.1, 1.3], true);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.5, 4), shell);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, -0.12, 1.05);
  add("Nose", nose, [0, -0.2, 1.4]);
  for (const sx of [-1, 1]) {
    const eye = new THREE.Group();
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), white);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), dark);
    pupil.position.z = 0.1;
    eye.add(ball, pupil);
    eye.position.set(sx * 0.34, 0.2, 0.86);
    add(sx < 0 ? "Eye L" : "Eye R", eye, [sx * 0.8, 0.3, 1.2]);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), shell);
    ear.scale.set(0.45, 1, 0.7);
    ear.position.set(sx * 0.93, 0.05, 0);
    add(sx < 0 ? "Ear L" : "Ear R", ear, [sx * 1.4, 0, 0]);
  }
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.95, 14), shell);
  neck.position.y = -1.3;
  add("Neck", neck, [0, -1.2, -0.4]);

  let explode = 0;
  let target = 0;
  let toggled = false;
  let yaw = 0;
  let pitch = 0;
  const v = new THREE.Vector3();
  rt.on(host, "click", () => {
    if (o.mode === "click") toggled = !toggled;
  });
  host.style.cursor = "pointer";
  rt.onDestroy(() => {
    labelEls.forEach((l) => l.remove());
    host.style.cursor = "";
  });

  rt.raf((t, dt) => {
    if (o.mode === "auto") target = rt.reduced ? 0.7 : (Math.sin(t * 0.7 - 1.2) * 0.5 + 0.5) ** 1.3;
    else if (o.mode === "pointer") target = pointer.inside ? clamp((pointer.y + 1) / 2) : 0;
    else target = toggled ? 1 : 0;
    explode = lerp(explode, target, 1 - Math.exp(-dt * 4));
    const e = ease.inOut(clamp(explode));
    for (const p of parts) {
      p.obj.position.copy(p.home).addScaledVector(p.dir, e * o.distance * (p.inner ? 1.1 : 1.5));
      p.obj.rotation.z += 0; // parts keep their orientation; only the group sways
    }
    const sway = rt.reduced ? 0 : Math.sin(t * 0.5) * 0.35 * o.spin;
    yaw = lerp(yaw, sway + pointer.x * 0.7, 0.08);
    pitch = lerp(pitch, -pointer.y * 0.18 * (o.mode === "pointer" ? 0 : 1) + 0.08, 0.08);
    root.rotation.set(pitch, yaw, 0);
    brain.rotation.y = t * 0.6;
    gear.rotation.z = t * 0.9;
    camera.position.set(0, 0.2, 8.6 + e * 1.4);
    camera.lookAt(0, 0, 0);
    const { w, h } = st.size();
    for (const p of parts) {
      p.obj.getWorldPosition(v).project(camera);
      p.label.style.transform = `translate(${((v.x * 0.5 + 0.5) * w).toFixed(1)}px,${((-v.y * 0.5 + 0.5) * h).toFixed(1)}px) translate(-50%,-50%)`;
      p.label.style.opacity = o.labels && e > 0.55 ? "1" : "0";
    }
    st.render(dt);
  });

  return rt.handle<Options>({
    update(n) {
      o = { ...o, ...n };
      host.style.background = o.background;
      (scene.background as THREE.Color).set(o.background);
      shell.color.set(o.skin);
      inner.color.set(o.accent);
      inner.emissive.set(o.accent);
      wire.color.set(o.accent);
    },
    replay() {
      explode = 0;
      toggled = false;
    },
  });
}
