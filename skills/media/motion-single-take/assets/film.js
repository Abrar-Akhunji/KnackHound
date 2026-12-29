// single-take: drawing toolkit and an 8-second sample. Brand comes from brand.json, never from here.
// For a new film keep the toolkit and write new scenes. The sample shows technique, not a storyboard to reuse.
import brand from '../brand.json'; import cfg from '../film.config.json';
const W = 640, H = 360, LEN = 6;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => cl((t - a) / (b - a));
const io = x => x < .5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2;
const out = x => 1 - (1 - x) ** 4;
const mix = (a, b, x) => a + (b - a) * x;
const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const SANS = '"Instrument Sans", Arial, sans-serif';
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
/* Single take: one interface in real space, one heavy camera, no cuts */
let uiCv;
function ui(c, t) {
  rr(c, 0, 0, 900, 560, 18, '#fdfdfb'); rr(c, 0, 0, 190, 560, [18, 0, 0, 18], C.deep);
  ['Overview', 'Messages', 'Contacts', 'Reports'].forEach((s, i) => { if (i === 1) rr(c, 14, 92 + i * 42, 162, 34, 8, C.main); say(c, s, 32, 109 + i * 42, 16, i === 1 ? '#fff' : '#9fbab2', { a: 'left', w: 500 }); });
  rr(c, 30, 32, 24, 24, 7, C.accent); say(c, 'Sample', 840, 56, 15, '#5b6b65', { a: 'right', w: 500 }); say(c, 'Messages', 226, 56, 32, C.deep, { a: 'left' });
  [['Sent', 226], ['Waiting', 436], ['Arrived', 646]].forEach(([s, x], i) => { rr(c, x, 92, 194, 78, 12, i === 2 ? C.pale : '#eff2ee'); say(c, s, x + 16, 114, 14, '#5b6b65', { a: 'left', w: 500 }); rr(c, x + 16, 136, 60 + i * 22, 14, 7, i === 2 ? C.accent : '#b9c7c0'); });
  ['Aarav', 'Meera', 'Kabir', 'Diya', 'Rohan'].forEach((n, i) => {
    const y = 196 + i * 66; c.fillStyle = '#e4e9e4'; c.fillRect(226, y + 62, 614, 1);
    c.beginPath(); c.arc(248, y + 31, 15, 0, 7); c.fillStyle = ['#ffb59f', '#a8d5c5', '#f6d08a', '#b7c9ee', '#e3b7d4'][i]; c.fill();
    say(c, n, 276, y + 31, 19, C.deep, { a: 'left', w: 600 }); rr(c, 400, y + 26, 170 - i * 16, 9, 5, '#d8dfd9');
    const on = i !== 2 || t > 3.1; const w = 104; rr(c, 736, y + 16, w, 30, 15, on ? C.second : '#e8e2cf'); say(c, on ? 'Arrived' : 'Waiting', 736 + w / 2, y + 32, 15, on ? '#fff' : '#7a6a34', { w: 600 });
  });
}
function take(c, t) {
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, C.pale); g.addColorStop(1, shade(C.accent, 1.55)); c.fillStyle = g; c.fillRect(0, 0, W, H);
  // the camera leaves until the screen is one small light
  const away = io(seg(t, 5.6, 6.9)); c.save(); c.translate(320, 180); c.scale(1 - away * .992, 1 - away * .992); c.translate(-320, -180);
  const a = io(seg(t, .5, 2.6)), b = io(seg(t, 3.9, 5.7));
  // start tight on an unknown surface, rise, dive to one row, then leave
  const s0 = io(seg(t, 0, 1.1));
  let zoom = mix(mix(2.2, .8, s0), 3.4, io(seg(t, 1.5, 2.8))), fx = mix(mix(120, 470, s0), 788, io(seg(t, 1.5, 2.8))), fy = mix(mix(120, 290, s0), 359, io(seg(t, 1.5, 2.8)));
  let yaw = mix(-.62, 0, a); zoom = mix(zoom, .56, b); fx = mix(fx, 450, b); fy = mix(fy, 280, b); yaw = mix(yaw, .5, b);
  if (Math.abs(yaw) < .004) { c.save(); c.translate(320, 180); c.scale(zoom, zoom); c.translate(-fx, -fy); c.shadowColor = 'rgba(15,40,30,.35)'; c.shadowBlur = 120; c.shadowOffsetY = 60; rr(c, 0, 0, 900, 560, 18, '#fff'); c.shadowColor = 'transparent'; ui(c, t); c.restore(); }
  else {
    uiCv = uiCv || off(3600, 2240); const u = uiCv.getContext('2d'); u.setTransform(4, 0, 0, 4, 0, 0); u.clearRect(0, 0, 900, 560); ui(u, t);
    const N = 450, cs = Math.cos(yaw), sn = Math.sin(yaw), D = 900 / zoom * .9, pr = X => { const x = (X - fx), d = D + x * sn; return [320 + x * cs * zoom * D / d, zoom * D / d]; };
    const order = [...Array(N).keys()]; if (sn > 0) order.reverse();
    for (const i of order) { const X = i * 900 / N, [x0, k0] = pr(X), [x1] = pr(X + 900 / N); if (k0 <= 0 || x1 < -5 || x0 > W + 5) continue; c.drawImage(uiCv, i * 3600 / N, 0, 3600 / N, 2240, x0, 180 - fy * k0, x1 - x0 + .8, 560 * k0); }
    const e = yaw < 0 ? pr(900) : pr(0); c.strokeStyle = C.accent; c.lineWidth = 2.5; c.beginPath(); c.moveTo(e[0], 180 - fy * e[1] + 12 * e[1]); c.lineTo(e[0], 180 + (560 - fy) * e[1] - 12 * e[1]); c.stroke();
  }
  c.restore();
  // focus falls off at the edges while the camera is close
  const m = io(seg(t, 1.9, 2.8)) * (1 - b); if (m > 0) { const q = c.createRadialGradient(320, 180, 60, 320, 180, 330); q.addColorStop(0, 'rgba(241,247,252,0)'); q.addColorStop(1, `rgba(241,247,252,${.92 * m})`); c.fillStyle = q; c.fillRect(0, 0, W, H); }
}


export function draw(c, t, L) {
  c.scale(cfg.width / W, cfg.height / H);
  take(c, t);
  const k = seg(t, 5.9, 6.7) * (1 - seg(t, 7, 7.5)); if (k > 0) { const g = c.createRadialGradient(320, 180, 0, 320, 180, 40); g.addColorStop(0, `rgba(255,255,255,${k})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(270, 130, 100, 100); }
  c.globalAlpha = io(seg(t, 6.7, 7.5)); mark(c, L, 320, 180, mix(236, 250, seg(t, 6.6, 8))); c.globalAlpha = 1;
}
