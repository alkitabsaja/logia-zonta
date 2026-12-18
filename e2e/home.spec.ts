import { expect, test } from "@playwright/test";

/* global location, document */

// Something from the app is on screen: not a blank page while the preview bundles, and not
// the browser's own error page while the dev server restarts.
const isAppShowing = () =>
  location.protocol.startsWith("http") &&
  Boolean(document.body.innerText.trim() || document.body.querySelector("canvas, img, svg"));

test("home screen looks the same", async ({ page }) => {
  // The preview can still be bundling, or restart after an install, so the page is opened
  // again until the app shows and stays.
  await expect(async () => {
    await page.goto("/");
    await page.waitForFunction(isAppShowing, null, { timeout: 30_000 });
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(isAppShowing)).toBe(true);
  }).toPass({ timeout: 150_000 });
  await expect(page).toHaveScreenshot("home.png", {
    fullPage: true,
  });
});
