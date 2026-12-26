import { expect, test, type Locator } from "@playwright/test";
import { openTool } from "./helpers";

// Set only large test fixtures through the native textarea input event. This
// exercises React's input handler and diff rendering while avoiding Playwright's
// massive-text insertion overhead; small inputs and checkbox use real UI actions.
async function setLargeTextareaFixture(locator: Locator, text: string) {
  await locator.evaluate((element, value) => {
    const textarea = element as HTMLTextAreaElement;
    const setValue = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
    if (!setValue) throw new Error("Textarea value setter missing");
    setValue.call(textarea, value);
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
  }, text);
  await expect(locator).toHaveValue(text);
}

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
  await setLargeTextareaFixture(original, lines.join("\n"));
  lines[1749] = "changed line";
  await setLargeTextareaFixture(modified, lines.join("\n"));
  await expect(page.getByRole("status")).toContainText("of 3501 lines");
  await page.getByRole("checkbox", { name: "Show changes only" }).check();
  const result = page.getByRole("region", { name: "Comparison results" });
  await expect(result.getByText("+ changed line", { exact: true })).toBeVisible();
  await setLargeTextareaFixture(modified, Array.from({ length: 3500 }, (_, i) => `different ${i}`).join("\n"));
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
