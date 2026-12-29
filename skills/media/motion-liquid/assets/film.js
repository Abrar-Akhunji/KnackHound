// liquid: drawing toolkit and an 8-second sample. Brand comes from brand.json, never from here.
// For a new film keep the toolkit and write new scenes. The sample shows technique, not a storyboard to reuse.
import brand from '../brand.json'; import cfg from '../film.config.json';
const W = 640, H = 360, LEN = 6;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => cl((t - a) / (b - a));
const io = x => x < .5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2;
const out = x => 1 - (1 - x) ** 4;
const mix = (a, b, x) => a + (b - a) * x;
const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const SANS = '"Varela Round", Arial, sans-serif';
const say = (c, s, x, y, size, col, o = {}) => {
  c.fillStyle = col; c.font = `400 ${size}px ${o.f || SANS}`;
  c.textAlign = o.a || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y);
};
const poly = (c, pts, col) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fillStyle = col; c.fill(); };
const rr = (c, x, y, w, h, r, col) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (col) { c.fillStyle = col; c.fill(); } };
const off = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };


const C = brand.colors;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const shade = (h, k) => 'rgb(' + rgb(h).map(v => Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k)).join(',') + ')';
const vec = (h, k) => 'vec3(' + rgb(h).map(v => ((v / 255) ** 2.2 * k).toFixed(4)).join(',') + ')';
/** Logo centred on x, y at width w. tint() gives its silhouette in one flat colour. */
const mark = (c, L, x, y, w) => { const h = w / brand.logoRatio; c.drawImage(L, x - w / 2, y - h / 2, w, h); };
const tint = (c, L, x, y, w, col) => { const h = w / brand.logoRatio, k = off(w * 3 | 0, h * 3 | 0), q = k.getContext('2d'); q.drawImage(L, 0, 0, k.width, k.height); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, k.width, k.height); c.drawImage(k, x - w / 2, y - h / 2, w, h); };
/** Paper texture. Same pattern every frame. */
let grCv; const grain = (c, a, s) => { if (!grCv) { grCv = off(512, 512); const q = grCv.getContext('2d'), d = q.createImageData(512, 512); for (let i = 0; i < 262144; i++) { const v = 150 + rnd(i) * 105; d.data.set([v, v, v, 255], i * 4); } q.putImageData(d, 0, 0); } c.save(); c.setTransform(s, 0, 0, s, 0, 0); c.globalAlpha = a; c.globalCompositeOperation = 'multiply'; c.fillStyle = c.createPattern(grCv, 'repeat'); c.fillRect(0, 0, 4000, 4000); c.restore(); };
/* Liquid: one body of colour that splits, joins and swallows the frame */
const G = rgb(C.pale), A = rgb(C.main), Z = rgb(C.accent);
let liqCv, liqIm;
function liquid(c, T) { const t = Math.min(T, 5.99);
  const w = 960, h = 540, Q = 3.75; liqCv = liqCv || off(w, h); const k = liqCv.getContext('2d'); liqIm = liqIm || k.createImageData(w, h);
  const s = io(seg(t, 1, 2.3)) * (1 - io(seg(t, 2.9, 3.9))), g = io(seg(t, 4, 4.9)), br = Math.sin(t * 2.1);
  const b = [[128 - s * 74, 72 + br * 3 + s * 8, 25 + 3 * br], [128, 72 - s * 24 * Math.sin(t * 1.4), 25], [128 + s * 74, 72 - br * 4 + s * 6, 25 - 3 * br], [128 + Math.sin(t * 1.3) * mix(34, 92, s), 72 + Math.cos(t * 1.7) * mix(20, 44, s), 12], [128 - Math.cos(t * 1.1) * mix(30, 100, s), 72 - Math.sin(t * 1.9) * mix(24, 46, s), 9], [128, 72, 1 + g * 210]];
  const d = liqIm.data; let o = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) {
    let f = 0; for (const q of b) { const a = x / Q - q[0], e = y / Q - q[1]; f += q[2] * q[2] / (a * a + e * e + 1); }
    const m = cl((f - 1) * 26 + .5), u = cl(x / w * .7 + y / h * .5 + .12 * Math.sin(t + x / Q / 40)), hi = cl(1 - Math.abs(f - 1.5) * 2.2) * .22 * (1 - g);
    d[o] = mix(G[0], mix(A[0], Z[0], u) + hi * 160, m); d[o + 1] = mix(G[1], mix(A[1], Z[1], u) + hi * 160, m); d[o + 2] = mix(G[2], mix(A[2], Z[2], u) + hi * 160, m); d[o + 3] = 255;
  }
  k.putImageData(liqIm, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(liqCv, 0, 0, W, H);
  c.globalAlpha = 1 - seg(t, .8, 1.3); say(c, 'waiting', 320, 180, 34, C.pale, { w: 500 });
  c.globalAlpha = seg(t, 4.5, 4.9) * (1 - seg(T, 5.7, 6.05)); say(c, 'arrived', 320, 180, mix(96, 78, out(seg(t, 4.5, 5.8))), C.pale, { w: 500 }); c.globalAlpha = 1;
}


export function draw(c, t, L) {
  c.scale(cfg.width / W, cfg.height / H);
  liquid(c, t);
  const g = io(seg(t, 6, 7.2)); if (g > 0) { c.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * 6.2832, r = 1 + .05 * Math.sin(a * 3 + t * 1.8) + .035 * Math.sin(a * 2 - t * 1.3); c[i ? 'lineTo' : 'moveTo'](320 + Math.cos(a) * r * 232 * g, 180 + Math.sin(a) * r * 118 * g); } c.fillStyle = '#ffffff'; c.fill(); c.globalAlpha = io(seg(t, 6.6, 7.3)); mark(c, L, 320, 180, 290); c.globalAlpha = 1; }
}
