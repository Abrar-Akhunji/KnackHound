// one-line: drawing toolkit and an 8-second sample. Brand comes from brand.json, never from here.
// For a new film keep the toolkit and write new scenes. The sample shows technique, not a storyboard to reuse.
import brand from '../brand.json'; import cfg from '../film.config.json';
const W = 640, H = 360, LEN = 6;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => cl((t - a) / (b - a));
const io = x => x < .5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2;
const out = x => 1 - (1 - x) ** 4;
const mix = (a, b, x) => a + (b - a) * x;
const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const SANS = '"Newsreader", Arial, sans-serif';
const say = (c, s, x, y, size, col, o = {}) => {
  c.fillStyle = col; c.font = `${o.w || 700} ${size}px ${o.f || SANS}`;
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
/* One line: a single stroke that never lifts, and a camera that follows the pen */
const LINE = (() => {
  const p = [], L = (x, y) => { const [a, b] = p[p.length - 1] || [x, y], n = Math.max(1, Math.hypot(x - a, y - b) / 3 | 0); for (let i = 1; i <= n; i++) p.push([mix(a, x, i / n), mix(b, y, i / n)]); };
  p.push([-160, 0]); L(60, 0);
  for (let i = 0; i <= 150; i++) { const u = i / 150; p.push([60 + u * 260, -Math.sin(u * 50) * 62 * Math.sin(u * 3.1416) * (.55 + .45 * Math.sin(u * 13))]); }
  L(380, 0); L(380, -40); L(380, 70); L(560, 70); L(560, -40); L(380, -40); L(470, 28); L(560, -40);
  for (let i = 0; i <= 160; i++) { const u = i / 160, a = u * 12.566; p.push([560 + u * 330 + Math.sin(a) * 40, -40 - (1 - Math.cos(a)) * 34 + u * 110]); }
  L(960, 70); L(960, -20); L(940, -8); L(1030, -92); L(1120, -8); L(1100, -20); L(1100, 70); L(1056, 70); L(1056, 14); L(1016, 14); L(1016, 70); L(1190, 70); L(1420, 70);
  const d = [0]; for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { p, d, n: d[d.length - 1] };
})();
function line(c, T) { const t = Math.min(T, 5.99);
  c.fillStyle = C.second; c.fillRect(0, 0, W, H); const go = io(seg(T, 5.9, 6.8)); c.save(); c.translate(-760 * go, 0);
  const u = seg(t, .1, 4.5), at = LINE.n * mix(u, io(u), .35), i = Math.max(1, LINE.d.findIndex(d => d >= at)), e = i < 1 ? LINE.p.length - 1 : i, [x, y] = LINE.p[e];
  let sx = 0, sy = 0, n = 0; for (let k = -70; k <= 24; k += 4) { const q = LINE.p[cl(e + k, 0, LINE.p.length - 1)]; sx += q[0]; sy += q[1]; n++; }
  const z = io(seg(t, 4.4, 5.5)), S = mix(1.55, .47, z), cx = mix(sx / n, 630, z), cy = mix(sy / n * .6, 20, z);
  c.save(); c.translate(320, 180 - z * 20); c.scale(S, S); c.translate(-cx, -cy); c.strokeStyle = C.pale; c.lineWidth = mix(3.2, 5.4, z); c.lineJoin = c.lineCap = 'round'; c.beginPath(); LINE.p.slice(0, e + 1).forEach((q, k) => k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke();
  if (z < 1) { c.beginPath(); c.arc(x, y, 5.5, 0, 7); c.fillStyle = C.pop; c.fill(); } c.restore();
  c.globalAlpha = seg(t, 5.2, 5.6); say(c, 'It found its way home', 320, 280, 24, C.pale, { w: 500 }); c.globalAlpha = 1; c.restore();
}


export function draw(c, t, L) {
  c.scale(cfg.width / W, cfg.height / H);
  line(c, t);
  // the same line carries on and closes around the logo
  const q = io(seg(t, 6, 7)), f = seg(t, 6.95, 7.25);
  if (q > 0) { c.save(); c.setLineDash([1500 * q, 3000]); c.strokeStyle = C.pale; c.lineWidth = 2.6; c.lineCap = c.lineJoin = 'round'; const b = new Path2D('M-20 262 L196 262 L150 300 L162 262 L150 262 Q120 262 120 232 L120 128 Q120 98 150 98 L490 98 Q520 98 520 128 L520 232 Q520 262 490 262 L196 262'); c.globalAlpha = f; c.fillStyle = C.pale; c.fill(new Path2D('M196 262 L150 300 L162 262 L150 262 Q120 262 120 232 L120 128 Q120 98 150 98 L490 98 Q520 98 520 128 L520 232 Q520 262 490 262 Z')); c.globalAlpha = 1; c.stroke(b); c.restore(); c.globalAlpha = f; mark(c, L, 320, 180, 300); c.globalAlpha = 1; }
}
