import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { ARGS, CHROME, launch, serve, watch } from "./lib.mjs";

const server = await serve(4185);
const browser = await launch();
try {
  for (const profile of [
    { width: 1280, height: 900, max: 4, gpu: 2 },
    { width: 390, height: 844, max: 2, gpu: 1 },
    { width: 390, height: 844, max: 1, gpu: 1, reducedMotion: "reduce" },
  ]) {
    const page = await browser.newPage({
      viewport: { width: profile.width, height: profile.height },
      hasTouch: profile.width < 720,
      reducedMotion: profile.reducedMotion ?? "no-preference",
    });
    await page.route("https://fonts.googleapis.com/**", (route) => route.fulfill({ contentType: "text/css", body: "" }));
    const errors = watch(page);
    await page.goto(server.url);
    await page.selectOption("#f-source", "dithercn");
    // Live previews require pointer entry or keyboard focus. Exercise more
    // cards than the GPU budget so a missing cap would actually fail.
    await page.setViewportSize({ width: profile.width, height: 2200 });
    const cards = page.locator("article.fx-tile:has(.pvbox[data-id])");
    for (let i = 0; i <= profile.gpu; i++) {
      const card = cards.nth(i);
      if (profile.width >= 720) await card.hover();
      else await card.focus();
      await card.locator(".pvbox iframe[data-pb]").waitFor({ state: "attached" });
    }
    const live = await page.locator(".pvbox iframe[data-pb]").count();
    assert.ok(live <= Math.min(profile.max, profile.gpu), `Dithercn frame budget at ${profile.width}px: ${live}`);
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, value: true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    assert.equal(await page.locator(".pvbox iframe[data-pb]").count(), 0);
    await page.evaluate(() => {
      delete document.hidden;
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await page.waitForFunction(() => document.querySelector(".pvbox iframe[data-pb]"));
    await page.evaluate(() => { location.hash = "#/c/tunnel-zoom"; });
    await page.locator(".dv:not([hidden]) iframe.pv-iframe").waitFor();
    assert.equal(await page.locator(".pvbox iframe[data-pb]").count(), 0);
    assert.equal(await page.locator(".st[data-running]").count(), 0);
    await page.keyboard.press("Escape");
    await page.locator(".dv").waitFor({ state: "hidden" });
    await page.evaluate(() => { location.hash = "#/c/%"; });
    await page.waitForFunction(() => document.getElementById("dv").hidden);
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
  await server.stop();
}

const fallbackServer = await serve(4186);
const fallbackBrowser = await chromium.launch({ executablePath: CHROME, args: [...ARGS, "--disable-webgl"] });
try {
  const page = await fallbackBrowser.newPage();
  await page.goto(`${fallbackServer.url}preview.html?id=tunnel-zoom&k=webgl`);
  await page.locator("#stage [role=status]").waitFor();
  assert.match(await page.locator("#stage [role=status]").textContent(), /WebGL/i);
} finally {
  await fallbackBrowser.close();
  await fallbackServer.stop();
}
console.log("Preview budgets, detail cleanup, malformed hash, and unavailable-WebGL fallback passed.");
