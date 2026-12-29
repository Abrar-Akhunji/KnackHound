import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Composition, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import cfg from "../film.config.json"; import brand from "../brand.json"; import fonts from "../fonts.json"; import { draw } from "./film";
const FPS = 60, SUB = Number(process.env.REMOTION_SUB ?? 1);
/** One canvas. Every frame is a pure function of time in seconds, so any frame can be drawn on its own.
 *  In the master each frame is 4 samples over a 180 degree shutter, which gives real motion blur. */
const Film = () => {
  const f = useCurrentFrame(), t = (Math.floor(f / SUB) + ((f % SUB) / SUB) * 0.5) / FPS, ref = useRef<HTMLCanvasElement>(null);
  const [logo, setLogo] = useState<HTMLImageElement | null>(null), [hold] = useState(() => delayRender("fonts and logo"));
  useEffect(() => { (async () => {
    await Promise.all(fonts.map(async (x: any) => { const k = new FontFace(x.family, `url(${staticFile("fonts/" + x.file)})`, { weight: x.weight ?? "400" }); (document.fonts as any).add(await k.load()); }));
    const im = new Image(); im.src = staticFile(brand.logo); await im.decode(); setLogo(im);
  })(); }, []);
  useLayoutEffect(() => { if (!logo) return; const c = ref.current!.getContext("2d")!; c.setTransform(1, 0, 0, 1, 0, 0); c.save(); draw(c, t, logo); c.restore(); continueRender(hold); }, [t, logo]);
  return <canvas ref={ref} width={cfg.width} height={cfg.height} style={{ width: cfg.width, height: cfg.height }} />;
};
export const Root = () => <Composition id="Film" component={Film} width={cfg.width} height={cfg.height} fps={FPS * SUB} durationInFrames={Math.round(cfg.seconds * FPS) * SUB} />;
