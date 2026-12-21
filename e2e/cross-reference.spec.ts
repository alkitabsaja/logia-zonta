import { expect, test } from "@playwright/test";

test("opening a TSKe reference selects and scrolls to its verse", async ({ page }) => {
  await page.goto("/reading?mode=study&book=43&chapter=3&verse=16&verseEnd=16");

  const sourceReference = page.getByRole("button", { name: "Cross-references for John 3:16" });
  await expect(sourceReference).toBeVisible();
  await sourceReference.click();
  await expect(page.getByText("Cross-references", { exact: true })).toBeVisible();

  const referenceButton = page.locator("button").filter({ hasText: /\d+:\d+/ }).first();
  await expect(referenceButton).toBeVisible();
  const referenceLabel = (await referenceButton.innerText()).trim();
  const verseMatch = referenceLabel.match(/(\d+):(\d+)$/);
  expect(verseMatch).not.toBeNull();
  await referenceButton.click();

  await expect(page.getByText(`${referenceLabel} · TSKe`, { exact: true })).toBeVisible();
  const targetVerse = page.locator(`[data-verse-number="${verseMatch?.[2]}"]`).first();
  await expect(targetVerse).toBeInViewport();
});
