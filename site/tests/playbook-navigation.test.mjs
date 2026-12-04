import assert from "node:assert/strict";
import test from "node:test";
import { chromium } from "../motion-playbook-source/node_modules/playwright-core/index.mjs";

const origin = process.env.KNACKHOUND_TEST_ORIGIN;
if (!origin) throw new Error("Set KNACKHOUND_TEST_ORIGIN to the running production build URL.");

const previousPath = "/skills?q=motion&view=list";
const toggle = ".motion-playbook-toggle";
const scripts = /\/_next\/static\/.*\.js(?:\?|$)/;

test("the Playbook shows one light-theme top bar and remembers the return URL when opened before hydration", async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
  });
  try {
    const context = await browser.newContext({ reducedMotion: "reduce", colorScheme: "dark" });
    const page = await context.newPage();
    await page.route("https://fonts.googleapis.com/**", (route) => route.fulfill({ contentType: "text/css", body: "" }));
    // With the source page's scripts blocked, the toggle follows its native href.
    await page.route(scripts, (route) => route.abort());
    await page.goto(origin + previousPath, { waitUntil: "domcontentloaded" });
    await page.unroute(scripts);
    await page.locator(toggle).click();
    await page.waitForURL(origin + "/playbook", { waitUntil: "domcontentloaded" });
    assert.equal(await page.evaluate(() => document.referrer), origin + previousPath);
    assert.equal(await page.locator("header.site-header").count(), 0);
    const frame = page.frameLocator("iframe.motion-playbook-frame");
    const back = frame.locator(toggle);
    await back.waitFor({ state: "visible" });
    await frame.locator(":root[data-theme='light']").waitFor();
    assert.equal(await back.getAttribute("href"), previousPath);
    await back.click();
    await page.waitForURL(origin + previousPath, { waitUntil: "domcontentloaded" });
  } finally {
    await browser.close();
  }
});

test("the preview dialog scrolls as one surface without breaking scroll-driven animations", async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
  });
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    await page.route("https://fonts.googleapis.com/**", (route) => route.fulfill({ contentType: "text/css", body: "" }));
    const playbook = origin + "/motion-playbook/index.html";
    const preview = page.frameLocator("iframe.pv-iframe");
    const dialog = page.locator(".dv-card");

    for (const [width, height, id] of [[320, 600, "kinetic-type"], [390, 820, "infinity-ribbon"], [1280, 800, "kinetic-type"]]) {
      await page.setViewportSize({ width, height });
      await page.goto(playbook + "#/c/" + id);
      await page.waitForFunction((id) => {
        const frame = document.querySelector("iframe.pv-iframe");
        return frame && new URL(frame.src).searchParams.get("id") === id;
      }, id);
      await preview.locator("#stage > *").first().waitFor();
      const scrollAreas = await dialog.evaluate((card) => {
        return [card, ...card.querySelectorAll("*")]
          .filter((element) => ["auto", "scroll"].includes(getComputedStyle(element).overflowY) &&
            element.scrollHeight > element.clientHeight + 1)
          .map((element) => element.className);
      });
      assert.deepEqual(scrollAreas, ["dv-card"], `at ${width}px`);
      assert.equal(await dialog.evaluate((card) => card.scrollWidth <= card.clientWidth + 1), true);
      assert.equal(await preview.locator("html").evaluate((root) => getComputedStyle(root).overflowY), "hidden");

      await dialog.evaluate((card) => { card.scrollTop = 550; });
      const toolbar = await dialog.evaluate((card) => Math.abs(
        card.querySelector(".dv-left-bar").getBoundingClientRect().top - card.getBoundingClientRect().top,
      ));
      assert.ok(toolbar < 2, "the controls stay visible while scrolling details");
      await page.getByRole("tab", { name: "Preview" }).press("ArrowRight");
      await page.locator("#p-prompt").waitFor();
      assert.equal(await page.evaluate(() => document.activeElement?.id), "t-prompt");
      assert.equal(await dialog.evaluate((card) => card.scrollTop), 0);
    }

    await page.setViewportSize({ width: 390, height: 820 });
    await page.goto(playbook + "#/c/scroll-notebook");
    await preview.locator("body.scroll").waitFor();
    await preview.locator("#stage > *").first().waitFor();
    const frame = await page.locator("iframe.pv-iframe").boundingBox();
    assert.ok(frame);
    await page.mouse.move(frame.x + frame.width / 2, frame.y + frame.height / 2);
    await page.mouse.wheel(0, 220);
    await preview.locator("html").evaluate((root) => new Promise((resolve, reject) => {
      const started = performance.now();
      const check = () => {
        if (root.scrollTop > 0) resolve();
        else if (performance.now() - started > 1000) reject(new Error("Scrolling did not reach the animation"));
        else requestAnimationFrame(check);
      };
      check();
    }));
    assert.equal(await dialog.evaluate((card) => card.scrollTop), 0);
  } finally {
    await browser.close();
  }
});
