/**
 * 3D orbit gallery (Three.js): image panels revolve around a vertical axis.
 * `cards` = flat cards facing outward; `cylinder` = curved panels that form a continuous cylindrical wall.
 * Drag to spin with inertia, scroll-wheel nudges it, hover slows it down.
 */
import { createRuntime, defaultsOf, lerp, type Handle, type ParamDef } from "../_lib/runtime";
import { createStage3D, THREE } from "../_lib/three";
import { resolveImages } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "layout", label: "Layout", type: "select", options: ["cards", "cylinder"], default: "cards" },
  { key: "count", label: "Panels", type: "range", min: 5, max: 16, step: 1, default: 9 },
  { key: "radius", label: "Radius", type: "range", min: 2.5, max: 6, step: 0.1, default: 4 },
  { key: "tilt", label: "Camera tilt", type: "range", min: -0.3, max: 0.6, step: 0.01, default: 0.18 },
  { key: "speed", label: "Idle spin", type: "range", min: 0, max: 1.5, step: 0.05, default: 0.35 },
  { key: "fade", label: "Back-side fade", type: "range", min: 0, max: 1, step: 0.05, default: 0.65 },
  { key: "background", label: "Background", type: "color", default: "#efece3" },
];
export interface Options {
  layout: "cards" | "cylinder";
  count: number;
  radius: number;
  tilt: number;
  speed: number;
  fade: number;
  background: string;
  images?: string[];
}
export const defaults = defaultsOf<Options>(params);
export const css = "";

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  let o: Options = { ...defaults, ...options };
  host.style.background = o.background;
  const st = createStage3D(rt, host, { fov: 34, z: 11, alpha: false, background: o.background });
  if (!st) return rt.handle<Options>({});
  const ring = new THREE.Group();
  st.scene.add(ring);
  let panels: THREE.Mesh[] = [];
  let built = "";
  let gen = 0;
  let spin = 0;
  let angle = 0;
  let hover = 0;

  async function build() {
    const mine = ++gen;
    const imgs = await resolveImages(o.images, o.count, 640, 800, 3);
    if (mine !== gen) return;
    panels.forEach((p) => {
      ring.remove(p);
      p.geometry.dispose();
      (p.material as THREE.MeshBasicMaterial).map?.dispose();
      (p.material as THREE.Material).dispose();
    });
    const n = o.count;
    const w = Math.min(2.6, ((Math.PI * 2 * o.radius) / n) * 0.9);
    const h = w * 1.25;
    panels = imgs.map((img, i) => {
      const a = (i / n) * Math.PI * 2;
      const mat = new THREE.MeshBasicMaterial({ map: st!.texture(img), side: THREE.DoubleSide, transparent: true });
      let mesh: THREE.Mesh;
      if (o.layout === "cylinder") {
        const len = (Math.PI * 2) / n - 0.012;
        mesh = new THREE.Mesh(new THREE.CylinderGeometry(o.radius, o.radius, h, 24, 1, true, a - len / 2 + Math.PI, len), mat);
        mesh.userData.a = a;
      } else {
        mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
        mesh.position.set(Math.sin(a) * o.radius, 0, Math.cos(a) * o.radius);
        mesh.rotation.y = a;
        mesh.userData.a = a;
      }
      ring.add(mesh);
      return mesh;
    });
    built = `${o.layout}|${o.count}|${o.radius}`;
    rt.invalidate();
  }
  void build();
  rt.on(host, "pointerenter", () => (hover = 1));
  rt.on(host, "pointerleave", () => (hover = 0));
  rt.on<WheelEvent>(host, "wheel", (e) => (spin += e.deltaY * 0.0006), { passive: true });
  host.style.cursor = "grab";

  rt.raf((_t, dt) => {
    if (built !== `${o.layout}|${o.count}|${o.radius}`) {
      built = `${o.layout}|${o.count}|${o.radius}`;
      void build();
    }
    if (st.pointer.down) {
      angle += st.pointer.dx * 0.006;
      spin = st.pointer.dx * 0.006 * 60;
    } else {
      spin = lerp(spin, 0, 1 - Math.exp(-dt * 2));
      angle += (spin + o.speed * 0.3 * (1 - hover * 0.8)) * dt;
    }
    st.pointer.dx = st.pointer.dy = 0;
    ring.rotation.y = angle;
    st.camera.position.set(st.pointer.x * 0.8, 1.2 + o.tilt * 7, 11.2);
    st.camera.lookAt(0, 0, 0);
    for (const p of panels) {
      // world-space facing: panels on the far side fade so the front reads clearly
      const wa = (p.userData.a as number) + angle;
      const front = Math.cos(wa) * 0.5 + 0.5;
      (p.material as THREE.MeshBasicMaterial).opacity = 1 - o.fade * (1 - front) * 0.85;
    }
    st.render(dt);
  });

  return rt.handle<Options>({
    update(next) {
      o = { ...o, ...next };
      host.style.background = o.background;
      (st.scene.background as THREE.Color).set(o.background);
      if (next.images) built = "";
    },
    replay() {
      angle = 0;
      spin = 0;
    },
  });
}
