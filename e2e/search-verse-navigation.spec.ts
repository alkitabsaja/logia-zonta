import { expect, test } from "@playwright/test";

test("opening a search result selects and scrolls to its verse", async ({ page }) => {
  await page.goto("/search");
  await page.getByLabel("Search words or phrase").fill("Nikodemus");
  await page.getByRole("button", { name: "Search", exact: true }).click();

  const result = page.getByRole("button").filter({ hasText: /\d+:\d+/ }).first();
  await expect(result).toBeVisible();
  const reference = (await result.innerText()).split("\n")[0].trim();
  const parts = reference.match(/^(.+\s+\d+):(\d+)$/);
  expect(parts).not.toBeNull();
  await result.click();

  await expect(page.getByText(parts?.[1] ?? "", { exact: true })).toBeVisible();
  const targetVerse = page.getByRole("button", { name: new RegExp(`^${reference.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\.`) });
  await expect(targetVerse).toBeVisible();
  await expect(targetVerse).toBeInViewport();
  await page.waitForTimeout(300);
  await expect(targetVerse).toHaveAttribute("aria-pressed", "true");
});
