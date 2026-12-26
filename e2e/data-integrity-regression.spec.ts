import { expect, test } from "@playwright/test";
import { openTool } from "./helpers";

test("JSON formatter rejects duplicate decoded object keys with no partial output", async ({ page }) => {
  await openTool(page, "json-formatter");
  const input = page.locator("textarea").nth(0);
  const output = page.locator("textarea").nth(1);
  await input.fill('{"a":1,"\\u0061":2}');
  await expect(page.getByRole("alert")).toContainText("Duplicate JSON object member name");
  await expect(output).toHaveValue("");
  await input.fill('[{"a":1},{"a":2}]');
  await expect(output).toHaveValue(/"a": 1[\s\S]*"a": 2/);
});

test("XML formatter retains mixed and xml:space-preserved text exactly", async ({ page }) => {
  await openTool(page, "xml-formatter");
  const input = page.locator("textarea").nth(0);
  const output = page.locator("textarea").nth(1);
  for (const xml of ['<p xml:space="preserve">  A <b>B</b> C  </p>', '<p><b>A</b> <b>B</b></p>', '<node> padded </node>']) {
    await input.fill(xml);
    await expect(output).toHaveValue(xml);
  }
});

test("text diff handles large small-edit files and explains excessive work without freezing", async ({ page }) => {
  await openTool(page, "text-diff");
  const original = page.getByLabel("Original text");
  const modified = page.getByLabel("Modified text");
  const lines = Array.from({ length: 3500 }, (_, i) => `line ${i}`);
  await original.fill(lines.join("\n"));
  lines[1749] = "changed line";
  await modified.fill(lines.join("\n"));
  await expect(page.getByRole("status")).toContainText("of 3501 lines");
  await page.getByRole("checkbox", { name: "Show changes only" }).check();
  const result = page.getByRole("region", { name: "Comparison results" });
  await expect(result.getByText("+ changed line", { exact: true })).toBeVisible();
  await modified.fill(Array.from({ length: 3500 }, (_, i) => `different ${i}`).join("\n"));
  await expect(page.getByRole("alert")).toContainText("too many differing lines");
  await expect(result).toHaveCount(0);
  // The user can recover immediately by replacing the comparison.
  await original.fill("old");
  await modified.fill("new");
  await expect(result.getByText("+ new", { exact: true })).toBeVisible();
});

test("text diff changes filter has a 44px touch target", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  try {
    const page = await context.newPage();
    await openTool(page, "text-diff");
    const checkbox = page.getByRole("checkbox", { name: "Show changes only" });
    await expect(checkbox).toBeVisible();
    const box = await checkbox.locator("..").boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
    expect(box?.width).toBeGreaterThanOrEqual(44);
    await checkbox.check();
    await expect(checkbox).toBeChecked();
  } finally {
    await context.close();
  }
});
