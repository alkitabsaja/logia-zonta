import { expect, test } from "@playwright/test";

test("opening an external Bible link keeps its verse selected", async ({ page }) => {
  await page.goto("/#JHN.3.16");

  const targetVerse = page.getByRole("button", { name: /^John 3:16\./ });
  await expect(targetVerse).toHaveAttribute("aria-pressed", "true");
  await expect(targetVerse).toBeInViewport();
  await page.waitForTimeout(300);
  await expect(targetVerse).toHaveAttribute("aria-pressed", "true");
});

test("opening a saved verse selects and scrolls to it", async ({ page }) => {
  await page.goto("/reading?book=43&chapter=3&verse=16&verseEnd=16&request=bookmark-test");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Bookmark saved.", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Next chapter" }).click();
  await expect(page.getByText("John 4", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Open reader menu" }).click();
  await page.getByRole("tab", { name: "Saved", exact: true }).click();
  await page.getByRole("button", { name: "John 3:16", exact: true }).click();

  const targetVerse = page.getByRole("button", { name: /^John 3:16\./ });
  await expect(targetVerse).toHaveAttribute("aria-pressed", "true");
  await expect(targetVerse).toBeInViewport();
});
