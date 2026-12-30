import assert from "node:assert/strict";
import test from "node:test";
import { chromium } from "../motion-playbook-source/node_modules/playwright-core/index.mjs";

const origin = process.env.KNACKHOUND_TEST_ORIGIN;
if (!origin) throw new Error("Set KNACKHOUND_TEST_ORIGIN to the running production build URL.");
const path = "/skills/motion-film-kit";
const github = "https://github.com/abrar225/motion-film-kit";
const prefix = "npx skills add abrar225/motion-film-kit --project --copy --skill ";

test("GitHub directory, search and copy controls work at desktop and mobile widths", async () => {
  const response = await fetch(origin + "/api/motion-film-kit");
  assert.equal(response.status, 200);
  const { directions, stale } = await response.json();
  assert.equal(stale, false, "GitHub feed could not refresh");
  assert.ok(directions.length);
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome" });
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 960 }, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.setDefaultTimeout(12000);
    // Capture writes without touching the user's clipboard.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", { value: { writeText: async value => { window.lastCopy = value; } } });
    });
    await page.goto(origin + path, { waitUntil: "networkidle" });
    const kit = page.locator(".film-kit");
    const rows = kit.locator("li");
    assert.equal(await rows.count(), directions.length);
    const copy = async (container, expected) => {
      assert.equal(await container.locator("code").textContent(), expected);
      await container.getByRole("button", { name: /Copy .*command/ }).click();
      assert.equal(await page.evaluate(() => window.lastCopy), expected);
    };
    await copy(kit.locator(".film-command"), prefix + "'*'");
    for (const [i, direction] of directions.entries()) {
      const row = rows.nth(i);
      assert.equal(await row.getAttribute("id"), direction.name);
      assert.equal((await row.locator("h3").innerText()).trim(), direction.title);
      assert.equal(await row.locator("a").getAttribute("href"), github + "/tree/main/skills/" + direction.name);
      await copy(row, prefix + [direction.name, ...direction.requires].join(" "));
    }
    const search = page.getByRole("searchbox", { name: "Search directions" });
    await search.fill("no such technique");
    await kit.getByRole("button", { name: "Clear search" }).click();
    assert.equal(await rows.count(), directions.length);
    await page.setViewportSize({ width: 360, height: 800 });
    await search.fill("motion-liquid");
    assert.equal(await rows.count(), 1);
    await rows.locator("summary").click();
    assert.ok(await rows.locator("code").isVisible());
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.goto(origin + "/skills?q=Flip%20Dot", { waitUntil: "networkidle" });
    const match = page.locator(".film-link").getByRole("link", { name: "Flip Dot" });
    await match.click();
    await page.waitForURL(origin + path + "#film-kinetic-type");
    await page.locator("li:target").waitFor();
    assert.equal(await page.locator("li:target").getAttribute("id"), "film-kinetic-type");
    await page.goto(origin + "/skills/media/motion-liquid");
    assert.equal(await page.locator(".film-link a").getAttribute("href"), path + "#motion-liquid");
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
