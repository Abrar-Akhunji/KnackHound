/**
 * Procedural botanical drawing for canvas 2D: stems, leaves and several flower heads, all from a seed.
 * Original generated artwork (no images). Used by the botanical scroll stories. No dependencies except ./art's rng.
 */
import { rng } from "./art";

export interface PlantStyle {
  stem: string;
  leaf: string;
  leaf2: string;
  petal: string;
  centre: string;
  line?: string;
  /** 0 daisy, 1 bell, 2 spiky, 3 berry cluster, 4 tulip */
  kind?: number;
}

export const PLANT_PALETTES: PlantStyle[] = [
  { stem: "#4e7a3a", leaf: "#6f9a4a", leaf2: "#3f6a33", petal: "#f4efe2", centre: "#e8b23a", kind: 0 },
  { stem: "#5a7f48", leaf: "#8aae62", leaf2: "#486f3a", petal: "#8c6bb8", centre: "#f0d27a", kind: 1 },
  { stem: "#6a8a3f", leaf: "#9ab85a", leaf2: "#55742f", petal: "#e0653d", centre: "#7a2a1c", kind: 2 },
  { stem: "#46704a", leaf: "#6fa07a", leaf2: "#355a3c", petal: "#c9486a", centre: "#f3d9a8", kind: 3 },
  { stem: "#58803c", leaf: "#7fa84e", leaf2: "#43682c", petal: "#f0b94a", centre: "#c47a1c", kind: 4 },
];

function leaf(c: CanvasRenderingContext2D, x: number, y: number, ang: number, len: number, col: string, line?: string) {
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(len * 0.25, -len * 0.32, len * 0.75, -len * 0.3, len, 0);
  c.bezierCurveTo(len * 0.75, len * 0.3, len * 0.25, len * 0.32, 0, 0);
  c.fillStyle = col;
  c.fill();
  if (line) {
    c.strokeStyle = line;
    c.lineWidth = Math.max(0.6, len * 0.012);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(len * 0.9, 0);
    c.stroke();
  }
  c.restore();
}

function head(c: CanvasRenderingContext2D, x: number, y: number, r: number, ang: number, st: PlantStyle, rnd: () => number) {
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  const k = st.kind ?? 0;
  if (k === 0 || k === 2) {
    const n = k === 0 ? 12 : 18;
    for (let i = 0; i < n; i++) {
      c.save();
      c.rotate((i / n) * Math.PI * 2);
      c.beginPath();
      c.ellipse(r * 0.68, 0, r * (k === 0 ? 0.52 : 0.62), r * (k === 0 ? 0.2 : 0.09), 0, 0, Math.PI * 2);
      c.fillStyle = st.petal;
      c.globalAlpha = 0.95;
      c.fill();
      c.restore();
    }
    c.beginPath();
    c.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    c.fillStyle = st.centre;
    c.fill();
  } else if (k === 1) {
    for (let i = 0; i < 3; i++) {
      c.save();
      c.rotate(-0.5 + i * 0.5);
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-r * 0.7, r * 0.2, -r * 0.6, r * 1.3, 0, r * 1.5);
      c.bezierCurveTo(r * 0.6, r * 1.3, r * 0.7, r * 0.2, 0, 0);
      c.fillStyle = st.petal;
      c.globalAlpha = 0.9;
      c.fill();
      c.restore();
    }
  } else if (k === 3) {
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.arc((rnd() - 0.5) * r * 1.6, (rnd() - 0.5) * r * 1.6, r * (0.22 + rnd() * 0.15), 0, Math.PI * 2);
      c.fillStyle = i % 3 ? st.petal : st.centre;
      c.fill();
    }
  } else {
    for (const s of [-1, 0, 1]) {
      c.beginPath();
      c.moveTo(0, r * 0.2);
      c.bezierCurveTo(s * r * 0.9, -r * 0.1, s * r * 0.8, -r * 1.4, s * r * 0.15, -r * 1.5);
      c.bezierCurveTo(s * r * -0.1, -r * 0.8, 0, 0, 0, r * 0.2);
      c.fillStyle = s === 0 ? st.centre : st.petal;
      c.fill();
    }
  }
  c.restore();
}

/**
 * Draw one plant growing up from (x, y). `grow` 0..1 grows it; `lean` bends the whole stem (radians, positive = right).
 * Returns the position of the flower head.
 */
export function drawPlant(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  h: number,
  seed: number,
  st: PlantStyle,
  grow = 1,
  lean = 0,
): { x: number; y: number } {
  const rnd = rng(seed);
  const g = Math.max(0, Math.min(1, grow));
  const steps = 22;
  const bend = (rnd() - 0.5) * 0.5 + lean;
  const pts: { x: number; y: number; a: number }[] = [];
  let px = x;
  let py = y;
  for (let i = 0; i <= steps * g; i++) {
    const t = i / steps;
    const a = -Math.PI / 2 + bend * t * t * 2 + Math.sin(t * 5 + seed) * 0.05;
    pts.push({ x: px, y: py, a });
    px += Math.cos(a) * (h / steps);
    py += Math.sin(a) * (h / steps);
  }
  c.lineCap = "round";
  c.strokeStyle = st.stem;
  c.lineWidth = Math.max(1.2, h * 0.012);
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
  c.stroke();
  const n = 5 + Math.floor(rnd() * 3);
  for (let i = 0; i < n; i++) {
    const idx = Math.floor((0.15 + (i / n) * 0.6) * steps);
    if (idx >= pts.length) break;
    const p = pts[idx];
    const side = i % 2 ? 1 : -1;
    const sc = Math.min(1, (g * steps - idx) / 5);
    leaf(c, p.x, p.y, p.a + side * (0.9 + rnd() * 0.4), h * (0.16 + rnd() * 0.08) * sc, i % 2 ? st.leaf : st.leaf2, "rgba(0,0,0,.12)");
  }
  const tip = pts[pts.length - 1];
  if (g > 0.55) {
    const f = Math.min(1, (g - 0.55) / 0.45);
    head(c, tip.x, tip.y, h * 0.1 * f, tip.a + Math.PI / 2, st, rnd);
  }
  return { x: tip.x, y: tip.y };
}
