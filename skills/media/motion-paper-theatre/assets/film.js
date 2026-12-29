// paper-theatre: drawing toolkit and an 8-second sample. Brand comes from brand.json, never from here.
// For a new film keep the toolkit and write new scenes. The sample shows technique, not a storyboard to reuse.
import brand from '../brand.json'; import cfg from '../film.config.json';
const W = 640, H = 360, LEN = 6;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => cl((t - a) / (b - a));
const io = x => x < .5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2;
const out = x => 1 - (1 - x) ** 4;
const mix = (a, b, x) => a + (b - a) * x;
const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const SANS = '"Bowlby One", Arial, sans-serif';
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
/* Paper theatre: layered card, twelve drawings a second, camera walks through the stage */
function paper(c, T) {
  const t = Math.floor(T * 12) / 12, f = Math.round(t * 12), wob = n => (rnd(f * 3 + n) - .5) * 1.6;
  const z = io(seg(t, .3, 4.6));
  c.fillStyle = C.accent; c.fillRect(0, 0, W, H);
  const layer = (d, fn) => {
    const s = 1 + z * d; c.save(); c.translate(320 + wob(d * 9), 200 + wob(d * 7)); c.scale(s, s); c.translate(-320, -200);
    c.shadowColor = 'rgba(40,10,30,.38)'; c.shadowBlur = 27; c.shadowOffsetY = 15; fn(); c.restore();
  };
  const hill = (y, amp, k, col) => { c.beginPath(); c.moveTo(-300, 700); for (let x = -300; x <= 940; x += 20) c.lineTo(x, y + Math.sin(x / k + amp) * amp); c.lineTo(940, 700); c.fillStyle = col; c.fill(); };
  layer(.05, () => { c.beginPath(); c.arc(452, 112, 46, 0, 7); c.fillStyle = C.pale; c.fill(); });
  layer(.16, () => hill(214, 22, 90, C.main));
  layer(.3, () => {
    poly(c, [[284, 232], [284, 160], [320, 128], [356, 160], [356, 232]], '#ffffff');
    poly(c, [[274, 164], [320, 122], [366, 164], [356, 172], [320, 140], [284, 172]], C.second);
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.fillStyle = C.deep; c.fillRect(306, 188, 28, 44);
    const o = Math.floor(seg(t, 3.5, 4.1) * 4) / 4;
    c.fillStyle = C.pop; c.fillRect(306, 188, 28, 44);
    c.fillStyle = C.deep; c.beginPath(); c.moveTo(306, 188); c.lineTo(306 + 28 * (1 - o), 188 + 7 * o); c.lineTo(306 + 28 * (1 - o), 232 + 7 * o); c.lineTo(306, 232); c.fill();
  });
  // the letter hangs on a thread and swings along
  const k = io(seg(t, .5, 3.6)), ex = mix(-60, 320, k), ey = 176 + Math.sin(t * 2.6) * 7 - Math.sin(k * 3.14) * 40, sw = Math.sin(t * 2.6) * .16;
  if (t < 3.9) {
    const s = 1 + z * .34; c.save(); c.translate(320, 200); c.scale(s, s); c.translate(-320, -200);
    c.strokeStyle = 'rgba(70,20,50,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(ex - 16, -90); c.lineTo(ex, ey - 14); c.stroke();
    c.translate(ex, ey); c.rotate(sw); const q = mix(1, .55, seg(t, 3, 3.8)); c.scale(q, q);
    c.shadowColor = 'rgba(40,10,30,.4)'; c.shadowBlur = 24; c.shadowOffsetY = 18; c.fillStyle = '#fff'; c.fillRect(-30, -19, 60, 38);
    c.shadowBlur = 9; c.shadowOffsetY = 6; poly(c, [[-30, -19], [30, -19], [0, 7]], '#e7ecf5'); c.restore();
  }
  layer(.62, () => hill(276, 20, 66, C.second));
  layer(1.05, () => { [40, 118, 540, 618].forEach((x, i) => { poly(c, [[x - 34, 330], [x, 196 - i % 2 * 24], [x + 34, 330]], C.deep); }); });
  layer(1.5, () => hill(338, 12, 50, shade(C.deep, .8)));
  // proscenium: two curtains part in steps
  const p = Math.floor(io(seg(t, 0, .9)) * 8) / 8;
  c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 42;
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = 320 + s * (i * 56 + p * 330); c.fillStyle = i % 2 ? shade(C.main, .8) : C.main; c.fillRect(s > 0 ? x : x - 58, -10, 58, 390); }
  c.shadowBlur = 0;
  const b = Math.floor(out(seg(t, 4.3, 4.9)) * 6) / 6;
  if (b > 0) { c.save(); c.translate(320, mix(-60, 74, b)); c.rotate(Math.sin(t * 5) * .03 * (1 - seg(t, 5, 5.7))); c.shadowColor = 'rgba(40,10,30,.4)'; c.shadowBlur = 30; c.shadowOffsetY = 18; c.fillStyle = '#ffffff'; c.fillRect(-120, -28, 240, 56); c.shadowBlur = 0; c.shadowOffsetY = 0; say(c, 'It arrived', 0, 2, 34, C.deep, { w: 900 }); c.restore(); }
}


export function draw(c, t, L) {
  c.scale(cfg.width / W, cfg.height / H);
  paper(c, Math.min(t, 5.99));
  // card layers close in steps around a window that holds the logo
  const e = Math.floor(io(seg(t, 5.7, 6.8)) * 10) / 10, up = Math.floor(io(seg(t, 6.4, 7.1)) * 7) / 7;
  if (e > 0) {
    c.save(); c.shadowColor = 'rgba(5,15,40,.45)'; c.shadowBlur = 30; c.shadowOffsetY = 15; c.fillStyle = '#ffffff'; c.fillRect(60, mix(380, 60, up), 520, 260);
    c.save(); c.shadowBlur = 5; c.shadowOffsetY = 4; mark(c, L, 320, mix(500, 180, up), 300); c.restore();
    [[C.accent, 0], [C.second, 26], [C.main, 52]].forEach(([k, d], i) => { const w = mix(760, 470 + d * 1.5, e) , h = mix(460, 200 + d, e); c.beginPath(); c.rect(-60, -60, 760, 480); for (let j = 0; j <= 48; j++) { const a = -j / 48 * 6.283, q = 1 + (rnd(j % 48 + i * 60) - .5) * .05, X = Math.cos(a), Y = Math.sin(a), n = Math.pow(Math.pow(Math.abs(X), 5) + Math.pow(Math.abs(Y), 5), -.2); c[j ? 'lineTo' : 'moveTo'](320 + X * n * w / 2 * q, 180 + Y * n * h / 2 * q); } c.fillStyle = k; c.fill('evenodd'); }); c.restore();
  }
  grain(c, .1, 2);
}
