/**
 * Scroll text distortion (WebGL2 shader over a text texture).
 * Giant rows of type slide in alternating directions as you scroll and are bent, waved or stretched by the
 * scroll velocity. With nothing scrolling it scrubs itself so the preview is alive; scrolling takes over.
 */
import { createRuntime, defaultsOf, type Handle, type ParamDef } from "../_lib/runtime";
import { createShaderPass, hex3 } from "../_lib/gl";
import { pinnedStage } from "../_lib/scroll";

export const params: ParamDef[] = [
  { key: "text", label: "Text", type: "text", default: "SCROLL IS A LANGUAGE" },
  { key: "mode", label: "Distortion", type: "select", options: ["wave", "bend", "stretch"], default: "wave" },
  { key: "amount", label: "Amount", type: "range", min: 0, max: 2, step: 0.05, default: 1 },
  { key: "rows", label: "Rows", type: "range", min: 1, max: 5, step: 1, default: 3 },
  { key: "travel", label: "Travel", type: "range", min: 0.5, max: 6, step: 0.1, default: 2.4 },
  { key: "split", label: "Colour split", type: "range", min: 0, max: 1, step: 0.05, default: 0.5 },
  { key: "length", label: "Scroll length (screens)", type: "range", min: 2, max: 8, step: 1, default: 4 },
  { key: "ink", label: "Ink", type: "color", default: "#f2efe6" },
  { key: "paper", label: "Paper", type: "color", default: "#111210" },
];
export interface Options {
  text: string;
  mode: "wave" | "bend" | "stretch";
  amount: number;
  rows: number;
  travel: number;
  split: number;
  length: number;
  ink: string;
  paper: string;
}
export const defaults = defaultsOf<Options>(params);
export const css = "";

const FRAG = `
uniform sampler2D uTex; uniform float uProg, uVel, uAmt, uRows, uTravel, uSplit, uMode, uTile;
uniform vec3 uInk, uPaper;
float samp(vec2 uv, float row){
  float dir = mod(row,2.)<.5 ? 1. : -1.;
  float x = fract(uv.x*uTile + dir*uProg*uTravel + row*.21);
  float a = texture(uTex, vec2(x, uv.y)).r; return a;
}
void main(){
  vec2 uv = vUv; float asp = uRes.x/uRes.y;
  float y = uv.y*uRows; float row = floor(y); float ly = fract(y);
  float v = uVel*uAmt;
  vec2 q = vec2(uv.x, ly);
  if(uMode<.5){ q.y += sin(uv.x*7.+uProg*14.+row)*v*.06; q.x += sin(ly*5.+row*2.)*v*.03; }
  else if(uMode<1.5){ float c = uv.x-.5; q.y = (ly-.5)/(1.+v*.35*(1.-c*c*4.))+.5 + c*c*v*.35; }
  else { q.x = (uv.x-.5)/(1.+abs(v)*.6)+.5; q.y = (ly-.5)/(1.+abs(v)*.25)+.5; }
  q.y = clamp(q.y,0.,1.); float s = uSplit*abs(v)*.012;
  float r = samp(vec2(q.x+s,q.y),row), g = samp(q,row), b = samp(vec2(q.x-s,q.y),row);
  vec3 col = mix(uPaper, uInk, vec3(r,g,b));
  outColor = vec4(col, 1.);
}`;

export function mount(host: HTMLElement, options: Partial<Options> = {}): Handle<Options> {
  const rt = createRuntime(host);
  let o: Options = { ...defaults, ...options };
  const view = { vel: 0 };
  let pass: ReturnType<typeof createShaderPass> = null;
  let tile = 1;
  let prog = 0;
  const sync = () => {
    if (!pass) return;
    const cv = document.createElement("canvas");
    const x = cv.getContext("2d")!;
    const unit = (o.text.trim() || "SCROLL") + "  ✦  ";
    x.font = '800 300px "Geist","Helvetica Neue",Arial,sans-serif';
    const w = Math.ceil(x.measureText(unit).width);
    cv.width = Math.min(4096, w);
    cv.height = 420;
    x.fillStyle = "#000";
    x.fillRect(0, 0, cv.width, cv.height);
    x.font = `800 ${300 * Math.min(1, 4096 / w)}px "Geist","Helvetica Neue",Arial,sans-serif`;
    x.fillStyle = "#fff";
    x.textBaseline = "middle";
    x.fillText(unit, 0, cv.height * 0.54);
    pass.texture("uTex", cv);
    tile = Math.max(0.2, (pin.stage.clientWidth / Math.max(1, pin.stage.clientHeight)) * o.rows * (cv.height / cv.width));
  };
  const popt = { lengthVh: o.length, autoplay: true, speed: 1.4 };
  const pin = pinnedStage(rt, host, popt, (p, vel) => {
    prog = p;
    view.vel += (vel - view.vel) * 0.35;
  });
  const cv = host.ownerDocument.createElement("canvas");
  cv.setAttribute("aria-hidden", "true");
  cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
  pin.stage.appendChild(cv);
  pass = createShaderPass(cv, FRAG);
  if (!pass) {
    rt.fail("This effect needs WebGL 2, which is not available in this browser.");
    return rt.handle<Options>({});
  }
  const gl = pass;
  rt.onDestroy(() => gl.dispose());
  sync();
  rt.resize((w, h) => {
    gl.size(w, h);
    sync();
  });
  rt.raf((t) => {
    // The wrapper is taller than the viewport, so the stage (not the host) defines the drawing size
    gl.uniform("uProg", prog);
    gl.uniform("uVel", Math.max(-3, Math.min(3, view.vel * 0.9)));
    gl.uniform("uAmt", o.amount);
    gl.uniform("uRows", o.rows);
    gl.uniform("uTravel", o.travel);
    gl.uniform("uSplit", o.split);
    gl.uniform("uMode", o.mode === "wave" ? 0 : o.mode === "bend" ? 1 : 2);
    gl.uniform("uTile", tile);
    gl.uniform("uInk", hex3(o.ink));
    gl.uniform("uPaper", hex3(o.paper));
    gl.size(pin.stage.clientWidth, pin.stage.clientHeight);
    gl.draw(t);
  });

  return rt.handle<Options>({
    update(n) {
      const re = n.text !== undefined || n.rows !== undefined;
      o = { ...o, ...n };
      popt.lengthVh = o.length;
      if (re) sync();
    },
    replay() {
      view.vel = 0;
    },
  });
}
