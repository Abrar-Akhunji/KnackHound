// isometric-machine: drawing toolkit and an 8-second sample. Brand comes from brand.json, never from here.
// For a new film keep the toolkit and write new scenes. The sample shows technique, not a storyboard to reuse.
import brand from '../brand.json'; import cfg from '../film.config.json';
const W = 640, H = 360, LEN = 6;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => cl((t - a) / (b - a));
const io = x => x < .5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2;
const out = x => 1 - (1 - x) ** 4;
const mix = (a, b, x) => a + (b - a) * x;
const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const SANS = '"Saira", Arial, sans-serif';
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
/* Isometric machine: parallel projection, constant speed, the camera rides the line */
function iso(c, t) {
  c.fillStyle = C.accent; c.fillRect(0, 0, W, H);
  const v = 1.15, pull = io(seg(t, 4.4, 5.6)), S = mix(46, 25, pull), cam = mix(1.2 + t * v, 5.2, pull);
  const P = (x, y, z) => [320 + (x - cam - y) * S * .866, 210 + (x - cam + y) * S * .5 - z * S];
  const box = (x, y, z, w, d, h, a, b, e) => { poly(c, [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], a); poly(c, [P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)], b); poly(c, [P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)], e); };
  c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 1;
  for (let i = -14; i < 28; i++) { let a = P(i, -12, 0), b = P(i, 14, 0); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); a = P(-14, i - 6, 0); b = P(28, i - 6, 0); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }
  // words are painted on the floor, along the axis
  const floor = (s, x, y, z) => { const o = P(x, y, 0); c.save(); c.transform(.866, .5, -.866, .5, o[0], o[1]); say(c, s, 0, 0, S * z, '#ffffff', { a: 'left', w: 900 }); c.restore(); };
  floor('Written', -.6, 2.4, .8); floor('Sorted', 3.4, 2.4, .8); floor('Arrived', 7.4, 2.4, .8);
  const Wh = '#ffffff', G1 = '#cfe0ff', G2 = '#a9cdee', D1 = shade(C.main, .8), D2 = shade(C.main, .62);
  // back posts of the two machines
  const gap = 1.6, ph = (t * v) % gap;
  const press = x0 => { const near = Math.abs(((x0 + .3 - ph) % gap + gap) % gap - gap / 2) / (gap / 2); return near; };
  const lane = (y, dir) => { box(-14, y, 0, 42, 1, .35, C.main, D1, D2); for (let i = -9; i < 18; i++) { const x = i * gap + (dir > 0 ? ph : gap - ph); box(x, y + .2, .35, .7, .6, .42, Wh, G1, G2); const l = [P(x + .08, y + .28, .77), P(x + .35, y + .52, .77), P(x + .62, y + .28, .77)]; c.strokeStyle = C.accent; c.lineWidth = Math.max(1.2, S * .05); c.beginPath(); c.moveTo(...l[0]); c.lineTo(...l[1]); c.lineTo(...l[2]); c.stroke(); } };
  lane(-7.6, -1); lane(-4.4, 1);
  box(-14, 0, 0, 42, 1, .35, C.main, D1, D2);
  for (let i = -30; i < 70; i++) { const x = i * .5 + (t * v) % .5; const a = P(x, 0, .352), b = P(x, 1, .352); c.strokeStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }
  box(2.2, -.75, 0, .8, .55, 2.5, shade(C.deep, 2.2), shade(C.deep, 1.5), C.deep); box(6.2, -.75, 0, .8, .55, 2.5, shade(C.deep, 2.2), shade(C.deep, 1.5), C.deep);
  for (let i = -8; i < 18; i++) {
    const x = i * gap + ph, on = x > 2.35, done = x > 6.35;
    box(x, .2, .35, .7, .6, done ? .5 : .42, done ? shade(C.pop, 1.35) : on ? Wh : G1, done ? C.pop : on ? G1 : G2, done ? shade(C.pop, .8) : on ? G2 : '#7fa5e6');
    if (on) { const h = .35 + (done ? .5 : .42), l = [P(x + .08, .28, h), P(x + .35, .52, h), P(x + .62, .28, h)]; c.strokeStyle = done ? C.second : C.accent; c.lineWidth = Math.max(1.2, S * .05); c.beginPath(); c.moveTo(...l[0]); c.lineTo(...l[1]); c.lineTo(...l[2]); c.stroke(); }
  }
  for (const x0 of [2.2, 6.2]) { const d = 1 - Math.min(1, press(x0) * 3), z = 1.55 - .55 * (d < 0 ? 0 : d); box(x0 + .1, -.3, z + .3, .6, 1.1, .22, shade(C.deep, 2.2), shade(C.deep, 1.5), C.deep); box(x0 + .15, .25, z, .5, .5, .3, Wh, G1, G2); }
  lane(5.4, -1);
}


export function draw(c, t, L) {
  c.scale(cfg.width / W, cfg.height / H);
  iso(c, Math.min(t, 5.99));
  // a slab with the logo rides in along the axis at one speed and stops
  const q = seg(t, 5.5, 7), d = (1 - q) * 520, o = [320 + d, 196 + d * .577];
  if (q > 0) { c.save(); c.transform(.866, .5, -.866, .5, o[0], o[1] + 26); c.fillStyle = shade(C.main, .7); c.fillRect(-250, -92, 500, 184); c.restore(); c.save(); c.transform(.866, .5, -.866, .5, o[0], o[1] + 13); c.fillStyle = shade(C.main, .85); c.fillRect(-250, -92, 500, 184); c.restore(); c.save(); c.transform(.866, .5, -.866, .5, o[0], o[1]); c.fillStyle = '#ffffff'; c.fillRect(-250, -92, 500, 184); mark(c, L, 0, 0, 400); c.restore(); }
}
