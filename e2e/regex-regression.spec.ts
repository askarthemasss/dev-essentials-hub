import { expect, test } from "@playwright/test";
import { openTool } from "./helpers";

test("regex counts full matches, not capture groups", async ({ page }) => {
  await openTool(page, "regex-tester");
  await page.getByLabel("Pattern", { exact: true }).fill("(a)(a)");
  await page.getByLabel("Flags", { exact: true }).fill("");
  await page.getByLabel("Test string").fill("aa aa");
  await expect(page.getByText("1 match: aa", { exact: true })).toBeVisible();
  await expect(page.getByText("Group 1: a", { exact: true })).toBeVisible();
  await expect(page.getByText("Group 2: a", { exact: true })).toBeVisible();
  await page.getByLabel("Flags", { exact: true }).fill("g");
  await expect(page.getByText("2 matches: aa, aa", { exact: true })).toBeVisible();
  await expect(page.getByText(/Capture groups/)).toHaveCount(0);
  await page.getByLabel("Flags", { exact: true }).fill("");
  await page.getByLabel("Pattern", { exact: true }).fill("(a)(b)?");
  await page.getByLabel("Test string").fill("a");
  await expect(page.getByText("1 match: a", { exact: true })).toBeVisible();
  await expect(page.getByText("Group 2: (unmatched)", { exact: true })).toBeVisible();
  await page.getByLabel("Flags", { exact: true }).fill("gg");
  await expect(page.getByRole("alert")).toContainText("Invalid flags");
  await page.getByLabel("Flags", { exact: true }).fill("");
  await page.getByLabel("Pattern", { exact: true }).fill("(");
  await expect(page.getByRole("alert")).toContainText("Invalid pattern");
});
