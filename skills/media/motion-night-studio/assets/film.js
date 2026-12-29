// night-studio: drawing toolkit and an 8-second sample. Brand comes from brand.json, never from here.
// For a new film keep the toolkit and write new scenes. The sample shows technique, not a storyboard to reuse.
import brand from '../brand.json'; import cfg from '../film.config.json';
const W = 640, H = 360, LEN = 6;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => cl((t - a) / (b - a));
const io = x => x < .5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2;
const out = x => 1 - (1 - x) ** 4;
const mix = (a, b, x) => a + (b - a) * x;
const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const SANS = '"Marcellus", Arial, sans-serif';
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
/* Night studio: a real object in the dark, and light does the moving */
let gl, glCv, uT, glBad;
function night(c, t) {
  if (!gl && !glBad) {
    glCv = off(cfg.width, cfg.height); gl = glCv.getContext('webgl', { preserveDrawingBuffer: true, antialias: false });
    if (!gl) glBad = 1; else {
      const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
      const fs = `precision highp float;uniform float T;
float rb(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float sm(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec2 M(vec3 p){p.xz*=R(-.55+T*.13);p.yz*=R(.12);
 float b=rb(p,vec3(1.35,.82,.26),.24);vec3 q=p-vec3(-.82,-.9,0.);q.xy*=R(-.62);b=sm(b,rb(q,vec3(.17,.42,.15),.12),.16);
 float d=9.;for(int i=0;i<3;i++){d=min(d,length(p-vec3(float(i-1)*.62,.02,.27))-.2);}
 b=max(b,-(d-.035));return d<b?vec2(d,2.):vec2(b,1.);}
vec3 N(vec3 p){vec2 e=vec2(.0015,0.);return normalize(vec3(M(p+e.xyy).x-M(p-e.xyy).x,M(p+e.yxy).x-M(p-e.yxy).x,M(p+e.yyx).x-M(p-e.yyx).x));}
float strip(vec3 r,vec3 d,float w,float l){d=normalize(d);vec3 u=normalize(cross(d,vec3(0.,1.,.01)));vec3 v=cross(u,d);float f=dot(r,d);if(f<=0.)return 0.;vec2 q=vec2(dot(r,u),dot(r,v))/f;return smoothstep(w,w*.35,abs(q.x))*smoothstep(l,l*.6,abs(q.y));}
void main(){vec2 u=(gl_FragCoord.xy-vec2(${cfg.width / 2}.,${cfg.height / 2}.))/${cfg.height / 2}.;
 vec3 o=vec3(0.,-.06,3.95-T*.12),d=normalize(vec3(u,-2.2));float s=0.;vec2 h;bool hit=false;
 for(int i=0;i<90;i++){h=M(o+d*s);if(h.x<.0012){hit=true;break;}s+=h.x*.9;if(s>9.)break;}
 float key=smoothstep(.5,1.6,T),sw=mix(-2.6,2.2,smoothstep(.2,4.2,T));vec3 col=vec3(.0012,.0012,.0016);
 col+=${vec(C.main, .07)}*key*exp(-2.2*length(u-vec2(sw*.35,-.1)));
 if(hit){vec3 p=o+d*s,n=N(p),r=reflect(d,n);vec3 L=vec3(sw,.6,1.2);
  float fr=pow(1.-max(dot(n,-d),0.),4.);float a=strip(r,L,.22,1.6),rim=strip(r,vec3(-1.5,1.4,-1.1),.5,2.2);
  float df=max(dot(n,normalize(L)),0.);
  if(h.y<1.5){col=${vec(C.main, 1.5)}*df*.6*key+vec3(.88,.95,1.)*a*(.8+fr)*key+${vec(C.accent, 1.3)}*rim*.8*smoothstep(0.,.6,T);col+=${vec(C.accent, 1)}*fr*.10;}
  else{float x=p.x*cos(-.55+T*.13)-p.z*sin(-.55+T*.13);float i=floor(clamp((p.x+.95)/.62,0.,2.));float on=smoothstep(3.6+i*.32,3.8+i*.32,T);col=mix(vec3(.05)+vec3(.5)*a*key+vec3(.25)*df*key,vec3(1.,1.,1.)*(1.1+.2*df),on);}}
 float dark=smoothstep(0.,.35,T);col*=dark;col=pow(col,vec3(.4545));gl_FragColor=vec4(col,1.);}`;
      const pr = gl.createProgram(); for (const [ty, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const k = gl.createShader(ty); gl.shaderSource(k, s); gl.compileShader(k); if (!gl.getShaderParameter(k, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(k)); gl.attachShader(pr, k); }
      gl.linkProgram(pr); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0); uT = gl.getUniformLocation(pr, 'T'); gl.viewport(0, 0, cfg.width, cfg.height);
    }
  }
  c.fillStyle = '#030304'; c.fillRect(0, 0, W, H);
  if (gl) { gl.uniform1f(uT, t); gl.drawArrays(gl.TRIANGLES, 0, 3); c.drawImage(glCv, 0, 0, W, H); } else say(c, '3D preview needs WebGL', 320, 180, 18, '#c9b8b0', { w: 500 });
  c.globalAlpha = seg(t, 4.7, 5.4); say(c, 'It arrived.', 440, 326, 22, C.pale, { w: 500 }); c.globalAlpha = 1;
}


export function draw(c, t, L) {
  c.scale(cfg.width / W, cfg.height / H);
  night(c, Math.min(t, 5.99));
  // lights out, then one light finds the logo
  const o = seg(t, 5.8, 6.1); if (o > 0) { c.fillStyle = `rgba(2,3,5,${o})`; c.fillRect(0, 0, W, H); }
  if (t > 6.2) { const x = mix(-60, 320, io(seg(t, 6.2, 7.3))), a = seg(t, 6.2, 6.6), g = c.createRadialGradient(x, 172, 20, x, 180, 330); g.addColorStop(0, '#ffffff'); g.addColorStop(.5, C.pale); g.addColorStop(.72, shade(C.main, .55)); g.addColorStop(1, '#020305'); c.globalAlpha = a; c.fillStyle = g; c.save(); c.translate(0, 180); c.scale(1, .62); c.translate(0, -180); c.fillRect(-20, -200, W + 40, 760); c.restore(); c.globalAlpha = 1; mark(c, L, 320, 180, 270); }
}
