// type-machine: drawing toolkit and an 8-second sample. Brand comes from brand.json, never from here.
// For a new film keep the toolkit and write new scenes. The sample shows technique, not a storyboard to reuse.
import brand from '../brand.json'; import cfg from '../film.config.json';
const W = 640, H = 360, LEN = 6;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => cl((t - a) / (b - a));
const io = x => x < .5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2;
const out = x => 1 - (1 - x) ** 4;
const mix = (a, b, x) => a + (b - a) * x;
const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const SANS = '"Archivo Black", Arial, sans-serif';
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
/* Type machine: letters only, hard cuts on the beat, words stretch and never bounce */
function type(c, t) {
  const B = .5, n = Math.floor(t / B), p = (t % B) / B, F = '"Archivo Black", Impact, sans-serif';
  const fill = (s, x, y, w, h, col) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.font = `100px ${F}`; c.textBaseline = 'alphabetic'; c.textAlign = 'left'; const m = c.measureText(s), a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent, l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight; c.translate(x, y); c.scale(w / (l + r), h / (a + d)); c.fillStyle = col; c.fillText(s, l, a); c.restore(); };
  const R = C.main, K = C.deep, L = C.pale, Y = C.pop, g = 8;
  const bg = col => { c.fillStyle = col; c.fillRect(0, 0, W, H); };
  if (n < 1) { bg(R); fill('W', -mix(500, 60, p), g, W + mix(1000, 120, p), H - g * 2, L); }
  else if (n < 2) { bg(R); fill('WAIT', g, g, W - g * 2, H - g * 2, L); }
  else if (n < 4) { bg(L); const q = (t - 1) / 1, k = 4; for (let i = 0; i < k; i++) { const u = .5 + .42 * Math.sin(q * 6.283 + i * 1.57), v = [0, 1, 2, 3].map(j => .5 + .42 * Math.sin(q * 6.283 + j * 1.57)), sum = v.reduce((a, b) => a + b), y = v.slice(0, i).reduce((a, b) => a + b, 0) / sum * H; fill(i % 2 ? 'STILL' : 'WAITING', g, y + 3, W - 2 * g, u / sum * H - 6, i === 2 ? R : K); } }
  else if (n < 5) { bg(K); const m = mix(.85, .15, p) * W; fill('SEND', g, g, m - g, H - 2 * g, Y); fill('IT', m + g, g, W - m - 2 * g, H - 2 * g, L); }
  else if (n < 7) { bg(Y); for (let i = 0; i < 5; i++) { const x = ((i % 2 ? -1 : 1) * (t - 2.5) * 640) % 320; c.font = `78px ${F}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = i === 2 ? R : K; for (let j = -2; j < 4; j++) c.fillText('MOVE', x + j * 320 - (i % 2 ? 0 : 80), 36 + i * 72); } }
  else if (n < 9) { const q = Math.floor((t - 3.5) / .25); bg([K, R, L, Y][q % 4]); fill(['IT', 'WENT', 'STRAIGHT', 'THERE'][q % 4], g, g, W - 2 * g, H - 2 * g, [L, K, R, K][q % 4]); }
  else if (n < 10) { bg(R); const k = Math.floor(p * 8); for (let i = 0; i < 8; i++) { const w = W / 8; c.save(); c.beginPath(); c.rect(i * w, 0, w, H); c.clip(); bg(i <= k ? L : K); fill('READ', g, g, W - 2 * g, H - 2 * g, i <= k ? K : L); c.restore(); } }
  else { const q = io(seg(t, 5, 5.35)); bg(L); const w = mix(W, 260, q), h = mix(H, 60, q); fill('READ', 320 - w / 2 + g, 180 - h / 2 + g, w - 2 * g, h - 2 * g, K); c.fillStyle = R; c.fillRect(0, H - 10, W * seg(t, 5.35, 5.6), 10); }
}


export function draw(c, t, L) {
  c.scale(cfg.width / W, cfg.height / H);
  type(c, Math.min(t, 5.99));
  if (t >= 6) { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); mark(c, L, 320, 180, t < 6.25 ? 1900 : t < 6.5 ? 760 : 330); c.fillStyle = C.main; c.fillRect(0, 0, W * seg(t, 6.5, 6.75), 10); }
}
