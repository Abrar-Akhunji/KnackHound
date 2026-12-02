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
