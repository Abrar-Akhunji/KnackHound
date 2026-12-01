/**
 * Vehicle path animation with camera follow / fly-through (Three.js).
 * A small car drives a closed spline road through a low-poly landscape. Cameras: follow (chase cam),
 * flythrough (nose cam skimming the road), overview (slow orbit above the route). Click cycles the camera.
 */
import { createRuntime, defaultsOf, lerp, type Handle, type ParamDef } from "../_lib/runtime";
import { createStage3D, THREE } from "../_lib/three";
import { rng } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "camera", label: "Camera", type: "select", options: ["follow", "flythrough", "overview"], default: "follow" },
  { key: "speed", label: "Speed", type: "range", min: 0.2, max: 3, step: 0.05, default: 1 },
  { key: "seed", label: "Route seed", type: "range", min: 1, max: 40, step: 1, default: 9 },
  { key: "trail", label: "Draw route trail", type: "bool", default: true },
  { key: "sky", label: "Sky", type: "color", default: "#f2c6a0" },
  { key: "road", label: "Road", type: "color", default: "#34322f" },
];
export interface Options {
  camera: "follow" | "flythrough" | "overview";
  speed: number;
  seed: number;
  trail: boolean;
  sky: string;
  road: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = "";

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  let o: Options = { ...defaults, ...options };
  host.style.background = o.sky;
  const st = createStage3D(rt, host, { fov: 55, z: 10, alpha: false, background: o.sky });
  if (!st) return rt.handle<Options>({});
  const sc = st.scene;
  sc.fog = new THREE.Fog(o.sky, 14, 48);
  sc.add(new THREE.HemisphereLight(0xffffff, 0x8a7a5a, 1.3));
  const sun = new THREE.DirectionalLight(0xfff0cf, 2.4);
  sun.position.set(-6, 10, 5);
  sc.add(sun);
  const world = new THREE.Group();
  sc.add(world);
  const flat = (c: string, p: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.95, ...p });
  let curve: THREE.CatmullRomCurve3;
  let car: THREE.Group;
  let trail: THREE.Line;
  let u = 0;
  const camPos = new THREE.Vector3(0, 6, 10);
  const look = new THREE.Vector3();
  const cams = ["follow", "flythrough", "overview"] as const;

  function build() {
    while (world.children.length) {
      const c = world.children[0];
      world.remove(c);
      c.traverse((m) => {
        const mm = m as THREE.Mesh;
        mm.geometry?.dispose?.();
        (mm.material as THREE.Material | undefined)?.dispose?.();
      });
    }
    const r = rng(o.seed * 13 + 1);
    const pts = Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2;
      const d = 6 + r() * 3.5;
      return new THREE.Vector3(Math.cos(a) * d * 1.25, Math.sin(a * 2 + r()) * 0.35, Math.sin(a) * d);
    });
    curve = new THREE.CatmullRomCurve3(pts, true, "catmullrom", 0.5);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(24, 36).rotateX(-Math.PI / 2), flat("#9bc47a"));
    ground.position.y = -0.6;
    world.add(ground);
    // road ribbon
    const N = 240;
    const pos: number[] = [];
    const idx: number[] = [];
    const P = new THREE.Vector3();
    const T = new THREE.Vector3();
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      curve.getPointAt(t % 1, P);
      curve.getTangentAt(t % 1, T);
      const nx = -T.z;
      const nz = T.x;
      const l = Math.hypot(nx, nz) || 1;
      pos.push(P.x + (nx / l) * 0.55, P.y - 0.5, P.z + (nz / l) * 0.55, P.x - (nx / l) * 0.55, P.y - 0.5, P.z - (nz / l) * 0.55);
      if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    world.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: o.road, roughness: 1, side: THREE.DoubleSide })));
    // roadside trees
    const cone = new THREE.ConeGeometry(0.28, 0.9, 5);
    const leaf = flat("#2f7a49");
    for (let i = 0; i < 70; i++) {
      curve.getPointAt(r(), P);
      const a = r() * 6.28;
      const d = 1.2 + r() * 5;
      const m = new THREE.Mesh(cone, leaf);
      m.position.set(P.x + Math.cos(a) * d, -0.1, P.z + Math.sin(a) * d);
      m.scale.setScalar(0.8 + r() * 0.9);
      world.add(m);
    }
    // car
    car = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.95), flat("#e2582d"));
    body.position.y = 0.15;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.17, 0.45), flat("#fbe9d0"));
    cab.position.set(0, 0.32, -0.05);
    car.add(body, cab);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 10).rotateZ(Math.PI / 2), flat("#1b1a18"));
      w.position.set(sx * 0.27, 0.1, sz * 0.3);
      car.add(w);
    }
    car.position.y = -0.5;
    world.add(car);
    const tp: THREE.Vector3[] = [];
    for (let i = 0; i <= 120; i++) tp.push(curve.getPointAt(i / 120).clone().setY(-0.44));
    trail = new THREE.Line(new THREE.BufferGeometry().setFromPoints(tp), new THREE.LineBasicMaterial({ color: "#fffbe8" }));
    world.add(trail);
    rt.invalidate();
  }
  build();
  let camIdx = cams.indexOf(o.camera);
  rt.on(host, "click", () => {
    camIdx = (camIdx + 1) % 3;
    o = { ...o, camera: cams[camIdx] };
  });
  host.style.cursor = "pointer";

  const P = new THREE.Vector3();
  const T = new THREE.Vector3();
  rt.raf((t, dt) => {
    u = (u + dt * 0.022 * o.speed) % 1;
    const uu = rt.reduced ? 0.1 : u;
    curve.getPointAt(uu, P);
    curve.getTangentAt(uu, T);
    car.position.set(P.x, P.y - 0.5, P.z);
    car.rotation.y = Math.atan2(T.x, T.z);
    trail.visible = o.trail;
    (trail.geometry as THREE.BufferGeometry).setDrawRange(0, Math.max(2, Math.floor(uu * 120)));
    const mode = o.camera;
    const want = new THREE.Vector3();
    if (mode === "follow") {
      want.copy(P).addScaledVector(T, -2.8).add(new THREE.Vector3(0, 1.5, 0));
      look.copy(P).addScaledVector(T, 1.5);
    } else if (mode === "flythrough") {
      want.copy(P).addScaledVector(T, 0.1).add(new THREE.Vector3(0, 0.35, 0));
      look.copy(P).addScaledVector(T, 4);
    } else {
      const a = t * 0.12;
      want.set(Math.cos(a) * 17, 13, Math.sin(a) * 17);
      look.set(0, 0, 0);
    }
    camPos.lerp(want, 1 - Math.exp(-dt * (mode === "flythrough" ? 12 : 3.5)));
    st.camera.position.copy(camPos);
    st.camera.lookAt(look);
    st.camera.fov = lerp(st.camera.fov, mode === "flythrough" ? 70 : 55, 0.08);
    st.camera.updateProjectionMatrix();
    st.render(dt);
  });

  return rt.handle<Options>({
    update(n) {
      const rebuild = "seed" in n || "road" in n;
      o = { ...o, ...n };
      host.style.background = o.sky;
      (sc.background as THREE.Color).set(o.sky);
      (sc.fog as THREE.Fog).color.set(o.sky);
      if (n.camera) camIdx = cams.indexOf(n.camera);
      if (rebuild) build();
    },
    replay() {
      u = 0;
    },
  });
}
