// Usage: node e2e/shot.mjs id[:kind[:scroll]] ...   -> /tmp/shots/<id>.png (+ console errors)
import fs from "node:fs";
import { launch, serve, watch } from "./lib.mjs";
fs.mkdirSync("/tmp/shots", { recursive: true });
const s = await serve(4180);
const b = await launch();
for (const a of process.argv.slice(2)) {
  const [id, kind = "dom", scrollTo] = a.split(":");
  const p = await b.newPage({ viewport: { width: +(process.env.VW || 900), height: +(process.env.VH || 560) } });
  const errs = watch(p);
  await p.goto(`${s.url}preview.html?id=${id}&k=${kind}&theme=${process.env.THEME || "light"}${process.env.P ? "&p=" + encodeURIComponent(process.env.P) : ""}`);
  await p.waitForTimeout(+(process.env.WAIT || 2200));
  if (scrollTo) {
    await p.evaluate((y) => scrollTo(0, y), +scrollTo);
    await p.waitForTimeout(600);
  }
  if (process.env.SC) {
    await p.evaluate((f) => {
      const r = document.querySelector(".pb-sx") || document.scrollingElement;
      r.scrollTop = f * (r.scrollHeight - r.clientHeight);
    }, +process.env.SC);
    await p.waitForTimeout(500);
  }
  if (process.env.MOVE) await p.mouse.move(450, 280, { steps: 6 });
  if (process.env.MOVE) await p.waitForTimeout(500);
  await p.screenshot({ path: `/tmp/shots/${id}${process.env.TAG || ""}.png` });
  console.log(id, errs.length ? errs : "ok");
  await p.close();
}
await b.close();
s.stop();
