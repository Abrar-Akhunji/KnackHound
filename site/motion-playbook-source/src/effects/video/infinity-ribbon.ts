/**
 * Infinity-loop / Möbius ribbon gallery (Three.js).
 * Image cards ride a figure-eight path; the ribbon can take a half twist so it reads as a Möbius strip.
 * Drag to spin it, release to let it glide back to the idle speed. Pass your own `images` URLs or use the generated art.
 */
import { createRuntime, defaultsOf, lerp, type Handle, type ParamDef } from "../_lib/runtime";
import { createStage3D, THREE } from "../_lib/three";
import { resolveImages } from "../_lib/art";

export const params: ParamDef[] = [
  { key: "count", label: "Cards", type: "range", min: 6, max: 28, step: 1, default: 14 },
  { key: "speed", label: "Idle speed", type: "range", min: 0, max: 1, step: 0.01, default: 0.18 },
  { key: "twist", label: "Möbius twist (half turns)", type: "range", min: 0, max: 2, step: 1, default: 1 },
  { key: "size", label: "Loop size", type: "range", min: 2, max: 5.5, step: 0.1, default: 4.4 },
  { key: "gap", label: "Card fill", type: "range", min: 0.5, max: 1, step: 0.01, default: 0.86 },
  { key: "depth", label: "Depth wobble", type: "range", min: 0, max: 2, step: 0.05, default: 0.9 },
  { key: "parallax", label: "Pointer parallax", type: "range", min: 0, max: 1, step: 0.05, default: 0.5 },
  { key: "background", label: "Background", type: "color", default: "#0e0f0d" },
];
export interface Options {
  count: number;
  speed: number;
  twist: number;
  size: number;
  gap: number;
  depth: number;
  parallax: number;
  background: string;
  /** Optional image URLs; missing ones fall back to generated art. */
  images?: string[];
}
export const defaults = defaultsOf<Options>(params);
export const css = "";

const TAU = Math.PI * 2;

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  let o: Options = { ...defaults, ...options };
  host.style.background = o.background;
  const st = createStage3D(rt, host, { fov: 38, z: 11, alpha: false, background: o.background });
  if (!st) return rt.handle<Options>({});
  const { scene, camera, pointer } = st;
  const group = new THREE.Group();
  scene.add(group);

  let cards: THREE.Mesh[] = [];
  let mats: THREE.MeshBasicMaterial[] = [];
  let geo: THREE.PlaneGeometry | null = null;
  let offset = 0;
  let spin = 0;
  let built = 0;
  let gen = 0;

  // point on a figure-eight (lemniscate of Bernoulli) with a depth wobble
  const P = (t: number, out: THREE.Vector3) => {
    const s = Math.sin(t);
    const d = 1 + s * s;
    // z = sin(t) puts the two passes through the crossing at opposite depths so cards never collide
    return out.set((o.size * Math.cos(t)) / d, (o.size * s * Math.cos(t)) / d, o.depth * s);
  };
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const T = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const twistQ = new THREE.Quaternion();
  const arc = () => o.size * 5.244;

  async function build() {
    const mine = ++gen;
    const imgs = await resolveImages(o.images, o.count, 640, 420, 11);
    if (mine !== gen) return;
    cards.forEach((c) => group.remove(c));
    mats.forEach((m) => {
      m.map?.dispose();
      m.dispose();
    });
    geo?.dispose();
    const w = (arc() / o.count) * o.gap;
    geo = new THREE.PlaneGeometry(w, w * 0.66);
    mats = imgs.map((img) => new THREE.MeshBasicMaterial({ map: st!.texture(img), side: THREE.DoubleSide }));
    cards = mats.map((m) => new THREE.Mesh(geo!, m));
    cards.forEach((c) => group.add(c));
    built = o.count;
    place();
    rt.invalidate();
  }

  function place() {
    for (let i = 0; i < cards.length; i++) {
      const u = (i / cards.length + offset) % 1;
      const t = u * TAU;
      P(t, a);
      P(t + 0.01, b);
      T.copy(b).sub(a).normalize();
      N.set(0, 0, 1);
      B.crossVectors(N, T).normalize();
      N.crossVectors(T, B).normalize();
      m4.makeBasis(T, B, N);
      q.setFromRotationMatrix(m4);
      twistQ.setFromAxisAngle(T, (o.twist * Math.PI * t) / TAU);
      cards[i].quaternion.copy(twistQ.multiply(q));
      cards[i].position.copy(a);
    }
  }

  void build();

  rt.raf((_t, dt) => {
    if (built !== o.count) {
      built = o.count;
      void build();
    }
    spin = lerp(spin, 0, 1 - Math.exp(-dt * 2.4));
    if (pointer.down) {
      spin = 0;
      offset -= pointer.dx * 0.0016;
      spin = -pointer.dx * 0.0016 * 60;
    } else offset += (spin + o.speed * 0.05) * dt;
    pointer.dx = pointer.dy = 0;
    offset = ((offset % 1) + 1) % 1;
    group.rotation.y = lerp(group.rotation.y, pointer.x * 0.35 * o.parallax, 0.06);
    group.rotation.x = lerp(group.rotation.x, 0.32 - pointer.y * 0.2 * o.parallax, 0.06);
    // keep the whole loop inside narrow (portrait) hosts
    const halfW = 11 * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
    group.scale.setScalar(Math.min(1, (halfW * 0.86) / (o.size * 1.05)));
    place();
    st.render(dt);
  });
  rt.on(host, "pointerdown", () => (host.style.cursor = "grabbing"));
  rt.on(host, "pointerup", () => (host.style.cursor = "grab"));
  host.style.cursor = "grab";
  camera.position.set(0, 0, 11);

  return rt.handle<Options>({
    update(next) {
      const rebuild = next.count !== undefined && next.count !== o.count;
      const geom = next.gap !== undefined || next.size !== undefined;
      o = { ...o, ...next };
      host.style.background = o.background;
      (scene.background as THREE.Color).set(o.background);
      if (rebuild || geom || next.images) built = -1;
    },
    replay() {
      offset = 0;
      spin = 0;
    },
  });
}
