/**
 * Minimal full-screen fragment-shader runner (WebGL2). No dependencies.
 *
 * Write only the fragment body: the header below declares `vUv`, `outColor`, `uRes` and `uTime`.
 * Samplers are bound with `pass.texture("uTex", image)`; floats with `pass.uniform("uAmount", 0.5)`.
 * Handles resize + devicePixelRatio, context loss / restore and disposal.
 */
export interface ShaderPass {
  uniform(name: string, v: number | number[]): void;
  texture(name: string, src: TexImageSource): void;
  size(w: number, h: number, dpr?: number): void;
  draw(time?: number): void;
  dispose(): void;
}

const VERT = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main(){ vUv = aPos * .5 + .5; gl_Position = vec4(aPos, 0., 1.); }`;
const HEAD = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 outColor;
uniform vec2 uRes; uniform float uTime;
`;

export function createShaderPass(canvas: HTMLCanvasElement, frag: string): ShaderPass | null {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: true, premultipliedAlpha: true });
  if (!gl) return null;
  const src = frag.trimStart().startsWith("#version") ? frag : HEAD + frag;
  const uniforms = new Map<string, number | number[]>();
  const textures = new Map<string, { tex: WebGLTexture | null; unit: number; src: TexImageSource }>();
  const locs = new Map<string, WebGLUniformLocation | null>();
  let prog: WebGLProgram | null = null;
  let vao: WebGLVertexArrayObject | null = null;
  let buf: WebGLBuffer | null = null;
  let time = 0;

  const compile = (type: number, code: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, code);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader compile error");
    return s;
  };
  const loc = (name: string) => {
    if (!locs.has(name)) locs.set(name, gl.getUniformLocation(prog!, name));
    return locs.get(name)!;
  };
  const upload = (name: string) => {
    const t = textures.get(name)!;
    if (!t.tex) t.tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + t.unit);
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, t.src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  const build = () => {
    locs.clear();
    prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, src));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link error");
    vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    textures.forEach((t, name) => {
      t.tex = null;
      upload(name);
    });
  };
  build();

  const onLost = (e: Event) => e.preventDefault();
  const onRestored = () => build();
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  return {
    uniform(name, v) {
      uniforms.set(name, v);
    },
    texture(name, s) {
      const ex = textures.get(name);
      if (ex) ex.src = s;
      else textures.set(name, { tex: null, unit: textures.size, src: s });
      upload(name);
    },
    size(w, h, dpr = Math.min(devicePixelRatio || 1, 2)) {
      const W = Math.max(1, Math.round(w * dpr));
      const H = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
      }
      gl.viewport(0, 0, W, H);
    },
    draw(t = time) {
      time = t;
      if (gl.isContextLost() || !prog) return;
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      gl.uniform2f(loc("uRes"), canvas.width, canvas.height);
      gl.uniform1f(loc("uTime"), t);
      uniforms.forEach((v, k) => {
        const l = loc(k);
        if (!l) return;
        if (typeof v === "number") gl.uniform1f(l, v);
        else if (v.length === 2) gl.uniform2fv(l, v);
        else if (v.length === 3) gl.uniform3fv(l, v);
        else gl.uniform4fv(l, v);
      });
      textures.forEach((tx, name) => {
        gl.activeTexture(gl.TEXTURE0 + tx.unit);
        gl.bindTexture(gl.TEXTURE_2D, tx.tex);
        gl.uniform1i(loc(name), tx.unit);
      });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      textures.forEach((t) => t.tex && gl.deleteTexture(t.tex));
      if (buf) gl.deleteBuffer(buf);
      if (vao) gl.deleteVertexArray(vao);
      if (prog) gl.deleteProgram(prog);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

/** `#rrggbb` to a normalised [r, g, b] triple for shader uniforms. */
export function hex3(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
