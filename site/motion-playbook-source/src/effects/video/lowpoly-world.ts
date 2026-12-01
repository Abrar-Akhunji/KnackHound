/**
 * Low-poly world (Three.js): a flat-shaded island with trees, wind turbines and drifting clouds, or an
 * architectural city of growing towers. Camera: orbit (auto + drag) or isometric (near-orthographic).
 */
import { clamp, createRuntime, defaultsOf, lerp, type Handle, type ParamDef } from "../_lib/runtime";
import { createStage3D, THREE } from "../_lib/three";
import { rng } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "scene", label: "Scene", type: "select", options: ["island", "city"], default: "island" },
  { key: "camera", label: "Camera", type: "select", options: ["orbit", "isometric"], default: "orbit" },
  { key: "seed", label: "Seed", type: "range", min: 1, max: 40, step: 1, default: 5 },
  { key: "speed", label: "Orbit speed", type: "range", min: 0, max: 1.5, step: 0.05, default: 0.35 },
  { key: "turbines", label: "Wind turbines", type: "range", min: 0, max: 8, step: 1, default: 4 },
  { key: "trees", label: "Trees / towers", type: "range", min: 10, max: 120, step: 5, default: 60 },
  { key: "sky", label: "Sky", type: "color", default: "#bfe3ef" },
];
export interface Options {
  scene: "island" | "city";
  camera: "orbit" | "isometric";
  seed: number;
  speed: number;
  turbines: number;
  trees: number;
  sky: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = "";

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  let o: Options = { ...defaults, ...options };
  host.style.background = o.sky;
  const st = createStage3D(rt, host, { fov: 30, z: 14, alpha: false, background: o.sky });
  if (!st) return rt.handle<Options>({});
  const sc = st.scene;
  sc.fog = new THREE.Fog(o.sky, 22, 46);
  sc.add(new THREE.HemisphereLight(0xffffff, 0x7a8f6a, 1.2));
  const sun = new THREE.DirectionalLight(0xfff1d0, 2.6);
  sun.position.set(6, 9, 4);
  sc.add(sun);
  const world = new THREE.Group();
  sc.add(world);
  const spinners: THREE.Object3D[] = [];
  const clouds: THREE.Mesh[] = [];
  const growers: THREE.Mesh[] = [];
  let yaw = 0.6;
  let vYaw = 0;
  let pitch = 0.5;

  const fn = (r: () => number) => {
    const ph = Array.from({ length: 4 }, () => r() * 6.28);
    return (x: number, z: number) => Math.sin(x * 0.45 + ph[0]) * 0.8 + Math.sin(z * 0.38 + ph[1]) * 0.7 + Math.sin((x + z) * 0.9 + ph[2]) * 0.25;
  };
  function clear() {
    while (world.children.length) {
      const c = world.children[0];
      world.remove(c);
      c.traverse((m) => {
        const mm = m as THREE.Mesh;
        mm.geometry?.dispose?.();
        (mm.material as THREE.Material | undefined)?.dispose?.();
      });
    }
    spinners.length = clouds.length = growers.length = 0;
  }
  const flat = (c: number | string, o2: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.9, ...o2 });

  function island() {
    const r = rng(o.seed * 17 + 3);
    const h = fn(r);
    const geo = new THREE.PlaneGeometry(14, 14, 28, 28);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const d = Math.hypot(x, z) / 7;
      const y = (h(x, z) + 0.9) * (1 - d * d) * 1.1 - 0.35 * d + (r() - 0.5) * 0.16 * Math.max(0, 1 - d); // jitter gives crisp facets
      pos.setY(i, y);
      c.set(y < 0.02 ? "#3f8fb0" : y < 0.25 ? "#e8d9a0" : y < 1.2 ? "#6fa65a" : y < 1.7 ? "#8b8f86" : "#f4f6f4");
      col.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const land = new THREE.Mesh(geo.toNonIndexed(), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }));
    land.geometry.computeVertexNormals();
    world.add(land);
    const sea = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 0.2, 40), flat("#2f78a6", { transparent: true, opacity: 0.85 }));
    sea.position.y = -0.1;
    world.add(sea);
    const treeGeo = new THREE.ConeGeometry(0.22, 0.7, 5);
    const trunk = flat("#6b4a32");
    const leaf = flat("#2f7a49");
    let placed = 0;
    for (let i = 0; i < o.trees * 6 && placed < o.trees; i++) {
      const x = (r() - 0.5) * 12;
      const z = (r() - 0.5) * 12;
      const y = (h(x, z) + 0.9) * (1 - (Math.hypot(x, z) / 7) ** 2) * 1.1 - 0.35 * (Math.hypot(x, z) / 7);
      if (y < 0.3 || y > 1.3) continue;
      const t = new THREE.Group();
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.25, 5), trunk);
      tr.position.y = 0.12;
      const cone = new THREE.Mesh(treeGeo, leaf);
      cone.position.y = 0.55;
      t.add(tr, cone);
      t.position.set(x, y, z);
      t.scale.setScalar(0.8 + r() * 0.6);
      world.add(t);
      placed++;
    }
    for (let i = 0; i < o.turbines; i++) {
      const a = (i / Math.max(1, o.turbines)) * 6.28 + r();
      const d = 2.2 + r() * 3;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      const y = (h(x, z) + 0.9) * (1 - (Math.hypot(x, z) / 7) ** 2) * 1.1 - 0.35 * (Math.hypot(x, z) / 7);
      const tw = new THREE.Group();
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 1.5, 6), flat("#f4f4f2"));
      mast.position.y = 0.75;
      const hub = new THREE.Group();
      hub.position.set(0, 1.5, 0.05);
      for (let b = 0; b < 3; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.7, 0.015), flat("#fafafa"));
        blade.position.y = 0.35;
        const pivot = new THREE.Group();
        pivot.rotation.z = (b * Math.PI * 2) / 3;
        pivot.add(blade);
        hub.add(pivot);
      }
      tw.add(mast, hub);
      tw.position.set(x, Math.max(0.3, y), z);
      tw.rotation.y = -a + 1;
      world.add(tw);
      spinners.push(hub);
    }
    for (let i = 0; i < 5; i++) {
      const cl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6 + r() * 0.4, 0), flat("#ffffff", { transparent: true, opacity: 0.92 }));
      cl.scale.set(1.8, 0.6, 1);
      cl.position.set((r() - 0.5) * 12, 2.8 + r() * 1.0, (r() - 0.5) * 12);
      world.add(cl);
      clouds.push(cl);
    }
  }
  function city() {
    const r = rng(o.seed * 19 + 7);
    const ground = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 0.3, 40), flat("#c9c3b1"));
    ground.position.y = -0.15;
    world.add(ground);
    const wins = document.createElement("canvas");
    wins.width = wins.height = 64;
    const x = wins.getContext("2d")!;
    x.fillStyle = "#e9e4d6";
    x.fillRect(0, 0, 64, 64);
    x.fillStyle = "#3d5a6c";
    for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) x.fillRect(6 + i * 15, 5 + j * 10, 9, 6);
    const tex = st!.texture(wins);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    for (let i = 0; i < o.trees; i++) {
      const gx = Math.round((r() - 0.5) * 12);
      const gz = Math.round((r() - 0.5) * 12);
      if (Math.hypot(gx, gz) > 7) continue;
      const hgt = 0.6 + r() * r() * 5.5 * (1 - Math.hypot(gx, gz) / 10);
      const t2 = tex.clone();
      t2.repeat.set(1, Math.max(1, Math.round(hgt * 1.2)));
      t2.needsUpdate = true;
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1, 0.8), new THREE.MeshStandardMaterial({ map: t2, color: new THREE.Color().setHSL(0.08 + r() * 0.08, 0.2, 0.75), roughness: 0.8 }));
      m.position.set(gx * 1.1, 0, gz * 1.1);
      m.userData.h = hgt;
      m.userData.d = r() * 1.5;
      world.add(m);
      growers.push(m);
    }
  }
  function build() {
    clear();
    if (o.scene === "island") island();
    else city();
    rt.invalidate();
  }
  build();
  rt.on(host, "pointerdown", () => (host.style.cursor = "grabbing"));
  rt.on(host, "pointerup", () => (host.style.cursor = "grab"));
  host.style.cursor = "grab";

  rt.raf((t, dt) => {
    if (st.pointer.down) {
      yaw -= st.pointer.dx * 0.008;
      vYaw = -st.pointer.dx * 0.008 * 60;
      pitch = clamp(pitch + st.pointer.dy * 0.004, 0.2, 1.1);
    } else {
      vYaw = lerp(vYaw, o.speed * 0.25, 1 - Math.exp(-dt * 1.5));
      yaw += vYaw * dt;
    }
    st.pointer.dx = st.pointer.dy = 0;
    const iso = o.camera === "isometric";
    const dist = iso ? 40 : 19;
    const pit = iso ? Math.atan(1 / Math.SQRT2) : pitch;
    const yawN = iso ? Math.round((yaw - Math.PI / 4) / (Math.PI / 2)) * (Math.PI / 2) + Math.PI / 4 : yaw;
    st.camera.fov = lerp(st.camera.fov, iso ? 13 : 30, 0.1);
    (sc.fog as THREE.Fog).near = dist + 2; // fog follows the camera distance so the far side of the world stays readable
    (sc.fog as THREE.Fog).far = dist + 26;
    st.camera.updateProjectionMatrix();
    st.camera.position.set(Math.sin(yawN) * Math.cos(pit) * dist, Math.sin(pit) * dist, Math.cos(yawN) * Math.cos(pit) * dist);
    st.camera.lookAt(0, 0.4, 0);
    spinners.forEach((s, i) => (s.rotation.z = t * (1.2 + i * 0.15)));
    clouds.forEach((c, i) => {
      c.position.x += dt * (0.25 + i * 0.05);
      if (c.position.x > 9) c.position.x = -9;
    });
    growers.forEach((m) => {
      const k = rt.reduced ? 1 : clamp((t - m.userData.d * 0.4) / 1.6);
      const e = 1 - (1 - k) ** 3;
      m.scale.y = Math.max(0.01, m.userData.h * e);
      m.position.y = m.scale.y / 2;
    });
    st.render(dt);
  });

  return rt.handle<Options>({
    update(n) {
      const rebuild = ["scene", "seed", "turbines", "trees"].some((k) => k in n);
      o = { ...o, ...n };
      host.style.background = o.sky;
      (sc.background as THREE.Color).set(o.sky);
      (sc.fog as THREE.Fog).color.set(o.sky);
      if (rebuild) build();
    },
    replay() {
      rt.resetClock();
    },
  });
}
