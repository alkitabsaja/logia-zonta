import fs from "node:fs/promises";

import { expect, test } from "@appetize/playwright";

// A screenshot of the device when a test fails, shown with its result.
test.afterEach(async ({ session }, testInfo) => {
  if (testInfo.status === testInfo.expectedStatus) return;
  const { data } = await session.screenshot("buffer");
  const file = testInfo.outputPath("screenshot.png");
  await fs.writeFile(file, data);
  await testInfo.attach("screenshot", { path: file, contentType: "image/png" });
});

test("the app opens on the device", async ({ session }) => {
  await session.waitUntilReady();
  const { data } = await session.screenshot("buffer");
  expect(data.byteLength).toBeGreaterThan(0);
});
