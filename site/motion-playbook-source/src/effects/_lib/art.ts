/**
 * Original, procedural demo artwork: no external image files, no licensing questions.
 * Every effect that shows "photos" accepts your own image URLs and falls back to these.
 * Zero dependencies.
 */

/** Small seeded random number generator (xorshift32). Same seed, same picture. */
export function rng(seed: number): () => number {
  let s = (Math.imul(seed | 0, 2654435761) >>> 0) || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

const PAL = [
  { sky: ["#f7e7c2", "#cfe0ea"], sun: "#e2582d", hills: ["#a9c28a", "#79a257", "#4f7b37", "#2f4d24"], ink: "#0f0f0e" },
  { sky: ["#f4c9a8", "#c9a7d8"], sun: "#fff4cf", hills: ["#8a5a83", "#5d3f73", "#3a2858", "#1f1a3b"], ink: "#fdfdfc" },
  { sky: ["#bfe3e6", "#eaf3d9"], sun: "#f2b33d", hills: ["#6fb3a8", "#3f8f8a", "#2a6a70", "#16434d"], ink: "#0f0f0e" },
  { sky: ["#1b2236", "#4a3b6b"], sun: "#f2d98d", hills: ["#44406b", "#2d2c52", "#1c1b3a", "#10102a"], ink: "#fdfdfc" },
  { sky: ["#ffe1d0", "#ffb59a"], sun: "#fffaf0", hills: ["#e2582d", "#b53d2c", "#7b2a2a", "#3d1a1f"], ink: "#fdfdfc" },
] as const;

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

function grain(ctx: CanvasRenderingContext2D, w: number, h: number, r: () => number, amount = 0.05) {
  const n = Math.floor((w * h) / 9);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = r() > 0.5 ? `rgba(255,255,255,${amount})` : `rgba(0,0,0,${amount})`;
    ctx.fillRect(r() * w, r() * h, 1.5, 1.5);
  }
}

/** A stylised landscape / abstract picture. Four looks, five palettes, endless seeds. */
export function photo(seed: number, w = 640, h = 420): HTMLCanvasElement {
  const [c, x] = canvas(w, h);
  const r = rng(seed * 97 + 13);
  const p = PAL[seed % PAL.length];
  const look = Math.floor(seed / PAL.length + seed) % 4;
  const sky = x.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, p.sky[0]);
  sky.addColorStop(1, p.sky[1]);
  x.fillStyle = sky;
  x.fillRect(0, 0, w, h);
  if (look === 0) {
    x.fillStyle = p.sun;
    x.beginPath();
    x.arc(w * (0.2 + r() * 0.6), h * (0.22 + r() * 0.15), h * 0.09, 0, 6.2832);
    x.fill();
    p.hills.forEach((col, i) => {
      const base = h * (0.5 + i * 0.12);
      const f1 = 1 + r() * 2;
      const f2 = 3 + r() * 3;
      const ph = r() * 6;
      x.fillStyle = col;
      x.beginPath();
      x.moveTo(0, h);
      for (let px = 0; px <= w; px += 6) x.lineTo(px, base - Math.sin((px / w) * f1 * 3.14 + ph) * h * 0.07 - Math.sin((px / w) * f2 * 3.14 + ph * 2) * h * 0.025);
      x.lineTo(w, h);
      x.fill();
    });
  } else if (look === 1) {
    const cols = [p.sun, ...p.hills];
    for (let i = 0; i < 6; i++) {
      x.fillStyle = cols[Math.floor(r() * cols.length)];
      const s = h * (0.25 + r() * 0.4);
      const px = r() * w;
      const py = h * (0.3 + r() * 0.6);
      if (i % 3 === 0) {
        x.beginPath();
        x.arc(px, py, s / 2, Math.PI, 0);
        x.rect(px - s / 2, py, s, s * 0.7);
        x.fill();
      } else if (i % 3 === 1) {
        x.beginPath();
        x.arc(px, py, s / 2, 0, 6.2832);
        x.fill();
      } else x.fillRect(px - s / 2, py - s / 4, s, s / 2);
    }
  } else if (look === 2) {
    p.hills.forEach((col, i) => {
      x.fillStyle = col;
      x.beginPath();
      x.moveTo(0, h);
      const amp = h * (0.05 + i * 0.01);
      const ph = r() * 6;
      for (let px = 0; px <= w; px += 5) x.lineTo(px, h * (0.38 + i * 0.16) + Math.sin(px / (28 + i * 9) + ph) * amp);
      x.lineTo(w, h);
      x.fill();
    });
    x.fillStyle = p.sun;
    x.beginPath();
    x.arc(w * 0.72, h * 0.3, h * 0.07, 0, 6.2832);
    x.fill();
  } else {
    x.fillStyle = p.sun;
    x.beginPath();
    x.arc(w * 0.3, h * 0.35, h * 0.12, 0, 6.2832);
    x.fill();
    p.hills.forEach((col, i) => {
      x.fillStyle = col;
      let px = -10;
      while (px < w) {
        const bw = 24 + r() * 52;
        const bh = h * (0.18 + r() * 0.3) * (1 + i * 0.12);
        x.fillRect(px, h - bh - i * 14, bw, bh + i * 14);
        if (i > 1) {
          x.fillStyle = "rgba(255,240,180,.55)";
          for (let wy = h - bh; wy < h - 16; wy += 14) if (r() > 0.5) x.fillRect(px + 6, wy, 5, 7);
          x.fillStyle = col;
        }
        px += bw + 2;
      }
    });
  }
  grain(x, w, h, r);
  return c;
}

export const photos = (n: number, w = 640, h = 420, seed = 1) => Array.from({ length: n }, (_, i) => photo(seed + i, w, h));

/** An original stylised character portrait (flat shapes, strong contrast; good for sampling into particles). */
export function portrait(w = 512, h = 640, hue = 28): HTMLCanvasElement {
  const [c, x] = canvas(w, h);
  const bg = x.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, `hsl(${hue + 150} 30% 88%)`);
  bg.addColorStop(1, `hsl(${hue + 190} 35% 70%)`);
  x.fillStyle = bg;
  x.fillRect(0, 0, w, h);
  const cx = w / 2;
  x.fillStyle = `hsl(${hue + 200} 45% 28%)`;
  x.beginPath();
  x.moveTo(cx - w * 0.42, h);
  x.quadraticCurveTo(cx - w * 0.4, h * 0.72, cx, h * 0.7);
  x.quadraticCurveTo(cx + w * 0.4, h * 0.72, cx + w * 0.42, h);
  x.fill();
  x.fillStyle = `hsl(${hue} 55% 62%)`;
  x.fillRect(cx - w * 0.08, h * 0.55, w * 0.16, h * 0.18);
  x.fillStyle = `hsl(${hue + 5} 24% 14%)`;
  x.beginPath();
  x.ellipse(cx, h * 0.38, w * 0.27, h * 0.25, 0, 0, 6.2832);
  x.fill();
  x.fillStyle = `hsl(${hue} 58% 70%)`;
  x.beginPath();
  x.ellipse(cx, h * 0.43, w * 0.21, h * 0.22, 0, 0, 6.2832);
  x.fill();
  x.fillStyle = `hsl(${hue + 5} 24% 14%)`;
  x.beginPath();
  x.ellipse(cx - w * 0.04, h * 0.27, w * 0.26, h * 0.1, -0.1, 0, 6.2832);
  x.fill();
  for (const s of [-1, 1]) {
    x.fillStyle = "#fff";
    x.beginPath();
    x.ellipse(cx + s * w * 0.085, h * 0.42, w * 0.036, h * 0.022, 0, 0, 6.2832);
    x.fill();
    x.fillStyle = "#111";
    x.beginPath();
    x.arc(cx + s * w * 0.085, h * 0.42, w * 0.017, 0, 6.2832);
    x.fill();
    x.strokeStyle = `hsl(${hue + 5} 24% 14%)`;
    x.lineWidth = w * 0.014;
    x.beginPath();
    x.moveTo(cx + s * w * 0.12, h * 0.385);
    x.lineTo(cx + s * w * 0.05, h * 0.375);
    x.stroke();
  }
  x.strokeStyle = `hsl(${hue} 40% 42%)`;
  x.lineWidth = w * 0.012;
  x.beginPath();
  x.moveTo(cx, h * 0.44);
  x.lineTo(cx - w * 0.018, h * 0.5);
  x.lineTo(cx + w * 0.012, h * 0.505);
  x.stroke();
  x.strokeStyle = "#8a2f2a";
  x.lineWidth = w * 0.018;
  x.lineCap = "round";
  x.beginPath();
  x.arc(cx, h * 0.52, w * 0.07, 0.2, Math.PI - 0.2);
  x.stroke();
  return c;
}

/** Text drawn to a canvas, handy as a texture or mask. */
export function textCanvas(text: string, w: number, h: number, o: { font?: string; color?: string; bg?: string } = {}) {
  const [c, x] = canvas(w, h);
  if (o.bg) {
    x.fillStyle = o.bg;
    x.fillRect(0, 0, w, h);
  }
  x.fillStyle = o.color ?? "#fff";
  x.textAlign = "center";
  x.textBaseline = "middle";
  let size = h * 0.7;
  const family = o.font ?? "system-ui, sans-serif";
  do {
    x.font = `600 ${size}px ${family}`;
    size *= 0.94;
  } while (x.measureText(text).width > w * 0.9 && size > 8);
  x.fillText(text, w / 2, h / 2);
  return c;
}

/** Load an image URL (with CORS enabled so it can be used as a WebGL texture). */
export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => res(i);
    i.onerror = () => rej(new Error("Could not load " + url));
    i.src = url;
  });
}

/** Resolve user URLs to drawable sources, falling back to procedural art for missing / failed images. */
export async function resolveImages(urls: string[] | undefined, count: number, w = 640, h = 420, seed = 1): Promise<TexImageSource[]> {
  const out: TexImageSource[] = [];
  for (let i = 0; i < count; i++) {
    const u = urls?.[i];
    if (u) {
      try {
        out.push(await loadImage(u));
        continue;
      } catch {
        /* fall through to procedural art */
      }
    }
    out.push(photo(seed + i, w, h));
  }
  return out;
}
