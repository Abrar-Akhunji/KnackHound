/**
 * Three.js stage helper: renderer, camera, resize, pointer tracking, context-loss handling and full disposal.
 * Needs: npm install three
 */
import * as THREE from "three";
import { clamp, type Runtime } from "./runtime";

export { THREE };

export interface Pointer {
  /** -1..1 across the host, y up. Eased toward the real pointer. */
  x: number;
  y: number;
  /** Raw target (not eased). */
  tx: number;
  ty: number;
  down: boolean;
  /** Pixels dragged since the last frame (consumed by the effect). */
  dx: number;
  dy: number;
  inside: boolean;
}

export interface Stage3D {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  pointer: Pointer;
  size(): { w: number; h: number };
  /** Ease the pointer and render one frame. Call once per frame. */
  render(dt?: number): void;
  /** Make a sRGB texture from any canvas / image. Disposed with the stage. */
  texture(src: TexImageSource): THREE.Texture;
  onResize(cb: (w: number, h: number) => void): void;
}

export function createStage3D(
  rt: Runtime,
  host: HTMLElement,
  o: { fov?: number; z?: number; alpha?: boolean; background?: string | null } = {},
): Stage3D | null {
  const canvas = host.ownerDocument.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y";
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: o.alpha ?? true, powerPreference: "high-performance" });
  } catch {
    rt.fail("This effect needs WebGL, which is not available in this browser.");
    return null;
  }
  host.appendChild(canvas);
  renderer.setClearColor(0x000000, o.alpha === false ? 1 : 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  if (o.background) scene.background = new THREE.Color(o.background);
  const camera = new THREE.PerspectiveCamera(o.fov ?? 40, 1, 0.1, 200);
  camera.position.z = o.z ?? 8;
  const owned: THREE.Texture[] = [];
  const pointer: Pointer = { x: 0, y: 0, tx: 0, ty: 0, down: false, dx: 0, dy: 0, inside: false };
  const resizers: Array<(w: number, h: number) => void> = [];

  const size = () => ({ w: Math.max(1, host.clientWidth), h: Math.max(1, host.clientHeight) });
  const fit = () => {
    const { w, h } = size();
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    resizers.forEach((f) => f(w, h));
    rt.invalidate();
  };
  rt.resize(fit);

  let lx = 0;
  let ly = 0;
  const move = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    pointer.tx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
    pointer.ty = clamp(-(((e.clientY - r.top) / r.height) * 2 - 1), -1, 1);
    if (pointer.down) {
      pointer.dx += e.clientX - lx;
      pointer.dy += e.clientY - ly;
    }
    lx = e.clientX;
    ly = e.clientY;
    pointer.inside = true;
    rt.invalidate();
  };
  rt.on<PointerEvent>(host, "pointermove", move);
  rt.on<PointerEvent>(host, "pointerdown", (e) => {
    pointer.down = true;
    lx = e.clientX;
    ly = e.clientY;
    host.setPointerCapture?.(e.pointerId);
  });
  const up = () => (pointer.down = false);
  rt.on(host, "pointerup", up);
  rt.on(host, "pointercancel", up);
  rt.on(host, "pointerleave", () => {
    pointer.inside = false;
    pointer.tx = 0;
    pointer.ty = 0;
  });

  rt.on(canvas, "webglcontextlost", (e) => e.preventDefault());
  rt.on(canvas, "webglcontextrestored", () => rt.invalidate());

  rt.onDestroy(() => {
    scene.traverse((obj) => {
      const m = obj as THREE.Mesh;
      m.geometry?.dispose?.();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const mat of mats) {
        for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose();
        mat.dispose();
      }
    });
    owned.forEach((t) => t.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  });

  return {
    renderer,
    scene,
    camera,
    canvas,
    pointer,
    size,
    render(dt = 0.016) {
      const k = 1 - Math.exp(-dt * 6);
      pointer.x += (pointer.tx - pointer.x) * k;
      pointer.y += (pointer.ty - pointer.y) * k;
      renderer.render(scene, camera);
    },
    texture(src) {
      const t = new THREE.Texture(src);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      t.needsUpdate = true;
      owned.push(t);
      return t;
    },
    onResize(cb) {
      resizers.push(cb);
    },
  };
}
