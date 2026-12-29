// print-riot: drawing toolkit and an 8-second sample. Brand comes from brand.json, never from here.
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
/* Print riot: two inks, coarse dots, torn edges, eight frames a second */
function riot(c, T) {
  const t = Math.floor(T * 8) / 8, f = Math.round(t * 8), j = n => (rnd(f * 5 + n) - .5) * 5, P = '#f4f2ea', PK = C.pop, BL = C.main;
  c.fillStyle = P; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'multiply';
  const dots = (col, ang, st, fn, ox = 0, oy = 0) => { c.fillStyle = col; const ca = Math.cos(ang), sa = Math.sin(ang); c.beginPath(); for (let a = -420; a < 420; a += st) for (let b = -420; b < 420; b += st) { const x = 320 + a * ca - b * sa, y = 180 + a * sa + b * ca; if (x < -9 || x > 649 || y < -9 || y > 369) continue; const r = Math.sqrt(cl(fn(x, y))) * st * .72; if (r > .5) { c.moveTo(x + ox + r, y + oy); c.arc(x + ox, y + oy, r, 0, 7); } } c.fill(); };
  const torn = (y, h, col, s) => { const a = [], b = []; for (let x = -10; x <= 650; x += 14) { a.push([x, y + rnd(x + s) * 13]); b.unshift([x, y + h + rnd(x * 3 + s) * 13]); } poly(c, a.concat(b), col); };
  const word = (s, y, size, col, r = 0) => { c.save(); c.translate(320 + j(9), y + j(4)); c.rotate(r); say(c, s, 0, 0, size, col, { f: '"Archivo Black", Impact, sans-serif', w: 400 }); c.restore(); };
  if (t < 1.75) { // an eye, watching the phone
    const look = f % 6 < 3 ? -34 : 34, eye = (x, y) => { const X = (x - 320) / 270, Y = (y - 180) / 128, lid = 1 - X * X - Math.abs(Y); if (lid < 0) return .16 + .5 * cl(-lid * .7); const r = Math.hypot(x - 320 - look, y - 180); return r < 34 ? 1 : r < 82 ? .62 - (r - 34) / 200 : .04; };
    dots(PK, .3, 11, (x, y) => eye(x, y) * .8, 7 + j(1), 4); dots(BL, 1.1, 11, eye, j(2), 0);
    if (t > .8) { c.globalCompositeOperation = 'source-over'; c.save(); c.translate(320, 306); c.rotate(-.05); c.fillStyle = C.deep; c.fillRect(-190, -34, 380, 68); say(c, 'STILL WAITING', 0, 3, 42, P, { f: '"Archivo Black", Impact, sans-serif', w: 400 }); c.restore(); }
  } else if (t < 3.1) { // the letter, torn across the sheet
    torn(70, 220, PK, 3); const q = (t - 1.75) / 1.35, X = mix(-140, 780, q);
    for (let i = 0; i < 4; i++) { const x = X - i * 128 + j(i), y = 180 + (i % 2 ? 24 : -24) + j(i + 20); c.save(); c.translate(x, y); c.rotate((rnd(i + f) - .5) * .3); c.globalCompositeOperation = 'source-over'; c.fillStyle = i ? P : '#fff'; c.fillRect(-58, -38, 116, 76); c.strokeStyle = BL; c.lineWidth = 7; c.strokeRect(-58, -38, 116, 76); c.beginPath(); c.moveTo(-58, -38); c.lineTo(0, 12); c.lineTo(58, -38); c.stroke(); c.restore(); }
    c.globalCompositeOperation = 'multiply'; dots(BL, .8, 13, (x, y) => y < 80 ? cl((80 - y) / 90) : y > 286 ? cl((y - 286) / 90) : 0);
  } else if (t < 4.25) { // ransom letters
    [...'GOING'].forEach((s, i) => { c.save(); c.translate(82 + i * 119 + j(i), 180 + (i % 2 ? 22 : -22) + j(i + 7)); c.rotate((rnd(i * 7 + (f >> 1)) - .5) * .32); c.globalCompositeOperation = 'source-over'; c.fillStyle = [PK, C.deep, BL, P, C.deep][i]; c.fillRect(-56, -78, 112, 156); if (i === 3) { c.strokeStyle = C.deep; c.lineWidth = 4; c.strokeRect(-56, -78, 112, 156); } say(c, s, 0, 4, 116, i === 3 ? BL : P, { f: i % 2 ? '"Abril Fatface", serif' : '"Archivo Black", Impact, sans-serif', w: i % 2 ? 700 : 400 }); c.restore(); });
  } else { // the finished two-ink poster
    c.fillStyle = PK; c.fillRect(0, 0, W, H); dots(BL, .5, 12, (x, y) => cl((y - 190) / 230)); const s = t < 4.5 ? 1.25 : 1;
    c.save(); c.translate(320, 160); c.scale(s, s); c.translate(-320, -160); word('GOT IT', 164, 146, BL, -.06); c.restore();
    if (t > 5) { c.globalCompositeOperation = 'source-over'; c.save(); c.translate(536, 292); c.rotate(-.22); c.strokeStyle = P; c.lineWidth = 5; c.strokeRect(-66, -24, 132, 48); say(c, 'READ', 0, 2, 32, P, { f: '"Archivo Black", Impact, sans-serif', w: 400 }); c.restore(); }
  }
  c.globalCompositeOperation = 'source-over';
}


export function draw(c, t, L) {
  c.scale(cfg.width / W, cfg.height / H);
  riot(c, Math.min(t, 5.99));
  const s = Math.floor(t * 8) / 8;
  if (s >= 6) { c.fillStyle = '#f4f2ea'; c.fillRect(0, 0, W, H); const d = s < 6.25 ? 14 : s < 6.5 ? 7 : 0; c.globalCompositeOperation = 'multiply'; if (d) { tint(c, L, 320 - d, 180 - d * .6, 380, C.pop); if (s >= 6.125) tint(c, L, 320 + d, 180 + d * .6, 380, C.main); } else mark(c, L, 320, 180, 380);
    [[24, 24], [616, 24], [24, 336], [616, 336]].forEach(([x, y]) => { c.strokeStyle = C.deep; c.lineWidth = 1; c.beginPath(); c.arc(x, y, 6, 0, 7); c.moveTo(x - 11, y); c.lineTo(x + 11, y); c.moveTo(x, y - 11); c.lineTo(x, y + 11); c.stroke(); }); [C.main, C.pop, C.second, C.deep].forEach((k, i) => { c.fillStyle = k; c.fillRect(272 + i * 25, 328, 20, 14); }); c.globalCompositeOperation = 'source-over'; }
  grain(c, .16, 1);
}
