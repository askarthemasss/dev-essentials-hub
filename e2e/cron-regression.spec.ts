import { expect, test } from "@playwright/test";
import { openTool } from "./helpers";

test("cron viewer accounts for every constraint and generator hides invalid schedules", async ({ page }) => {
  await openTool(page, "cron-viewer");
  const cron = page.getByLabel("Cron expression");
  await cron.fill("*/5 9 * * *");
  await expect(page.getByText(/every 5 minutes.*Hour: 09/)).toBeVisible();
  await cron.fill("61 25 * * *");
  await expect(page.getByRole("alert")).toContainText("Invalid minute");
  await cron.fill("0  9 * * *");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page.getByText(/Minute: 00; Hour: 09/)).toBeVisible();

  await openTool(page, "cron-generator");
  await page.getByLabel("minute field").fill("61");
  await expect(page.getByRole("alert")).toContainText("Invalid minute");
  await page.getByLabel("minute field").fill("*/5");
  await page.getByLabel("hour field").fill("9");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page.getByText("*/5 9 * * *", { exact: true })).toBeVisible();
});
