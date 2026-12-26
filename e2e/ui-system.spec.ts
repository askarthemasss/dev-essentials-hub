import { expect, test } from "@playwright/test";
import { expectNoAccessibilityViolations, expectNamedControls, openTool } from "./helpers";

const searchTools = (page: import("@playwright/test").Page) =>
  page.getByRole("combobox", { name: "Search tools, MCP operations, resources, skills and security references" });

test.describe("catalogue shell", () => {
  test("quick search is visible, labelled and returns focus on Escape", async ({ page }) => {
    await page.goto("/");

    const trigger = page.getByRole("button", { name: /Quick open/ });
    await expect(trigger).toBeVisible();
    await trigger.click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    const input = searchTools(page);
    await expect(input).toBeFocused();
    await input.fill("uuid");
    await expect(page.getByRole("option", { name: /UUID Generator/ })).toBeVisible();
    await expectNoAccessibilityViolations(page);

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("selecting a result moves focus to the tool page main region", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Quick open/ }).click();

    await searchTools(page).fill("uuid");
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(/\/tool\/uuid-generator$/);
    await expect(page.locator("#main-content")).toBeFocused();
  });

  test("quick search finds resources and opens them externally", async ({ page, context }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Quick open/ }).click();

    await searchTools(page).fill("excalidraw");
    const option = page.getByRole("option", { name: /Excalidraw/ });
    await expect(option).toBeVisible();
    await expect(option).toContainText("Resource");

    const popupPromise = context.waitForEvent("page");
    await page.keyboard.press("Enter");
    const popup = await popupPromise;
    await expect(popup).toHaveURL(/excalidraw\.com/);
    await popup.close();
    await expect(page.getByRole("dialog")).toBeHidden();
  });

  test("quick search groups relevant matches, supports related suggestions and opens MCP metadata", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Control+k");
    const input = searchTools(page);
    await input.fill("JSON formatter");
    const first = page.getByRole("option").first();
    await expect(first).toContainText("JSON Formatter");
    const related = page.getByRole("group", { name: "Related suggestions" });
    await expect(related.getByRole("option", { name: /Format JSON/ })).toBeVisible();
    await input.fill("json");
    await expect(page.getByRole("group", { name: "Local MCP operations" })).toBeVisible();
    await input.fill("json_validate");
    await expect(page.getByRole("option").first()).toContainText("Validate JSON");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/agents\?mode=callable&q=json_validate#catalog$/);
    await expect(page.getByRole("searchbox", { name: "Search capabilities" })).toHaveValue("json_validate");
  });

  test("quick search arrows navigate to a related operation", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Quick open/ }).click();
    const input = searchTools(page);
    await input.fill("json formatter");
    await expect(page.getByRole("option").first()).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("option").nth(1)).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: /Quick open/ })).toBeFocused();
  });

  test("quick search clears stale matches and selects the newly ranked first result with Enter", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Quick open/ }).click();
    const input = searchTools(page);
    await input.fill("json");
    await page.keyboard.press("ArrowDown");
    await input.fill("zzxqwerewq");
    await expect(page.getByText("No matching items")).toBeVisible();
    await expect(page.getByRole("option")).toHaveCount(0);
    await input.fill("GUID");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/tool\/uuid-generator$/);
  });

  test("skip link reveals and moves focus to the catalogue", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");

    const skipLink = page.getByRole("link", { name: "Skip to main content" });
    await expect(skipLink).toBeVisible();
    await skipLink.press("Enter");

    await expect(page.locator("#main-content")).toBeFocused();
  });
});

test.describe("copy and validation feedback", () => {
  test("copy waits for the clipboard and announces success", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await openTool(page, "json-formatter");

    await page.locator("textarea").first().fill('{"name":"Ada"}');
    const copy = page.getByRole("button", { name: "Copy output to clipboard" });
    await copy.click();

    await expect(copy).toContainText("Copied");
    await expectNoAccessibilityViolations(page);
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toContain('"name": "Ada"');
  });

  test("copy reports a rejected clipboard write", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText: () => Promise.reject(new Error("denied")) },
      });
      // The legacy fallback must fail too, or the copy genuinely succeeds.
      document.execCommand = () => false;
    });
    await openTool(page, "json-formatter");

    await page.locator("textarea").first().fill('{"name":"Ada"}');
    const copy = page.getByRole("button", { name: "Copy output to clipboard" });
    await copy.click();

    await expect(copy).toContainText("Copy failed");
    await expect(
      page.getByText("Copy failed. Check clipboard permissions and try again."),
    ).toBeAttached();
  });

  test("invalid JSON shows an associated inline error, not fake output", async ({ page }) => {
    await openTool(page, "json-formatter");

    const input = page.locator("textarea").first();
    await input.fill('{"name": }');

    const error = page.getByRole("alert");
    await expect(error).toContainText("Invalid JSON");
    await expect(input).toHaveAttribute("aria-invalid", "true");

    const describedBy = await input.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    await expect(page.locator(`[id="${describedBy}"]`)).toContainText("Check for a missing comma");

    await expect(page.locator("textarea").nth(1)).toHaveValue("");
    await expectNoAccessibilityViolations(page);
  });

  test("invalid YAML shows an associated inline error, not fake output", async ({ page }) => {
    await openTool(page, "yaml-formatter");

    const input = page.locator("textarea").first();
    await input.fill("name: [Ada\n");

    const error = page.getByRole("alert");
    await expect(error).toContainText("Invalid YAML");
    await expect(error).toContainText("Check indentation, quotes and colons.");
    await expect(input).toHaveAttribute("aria-invalid", "true");

    const describedBy = await input.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    await expect(page.locator(`[id="${describedBy}"]`)).toContainText("Invalid YAML");
    await expect(page.locator("textarea").nth(1)).toHaveValue("");
    await expectNoAccessibilityViolations(page);
  });

  test("repeated-row inputs carry row-specific names", async ({ page }) => {
    await openTool(page, "env-generator");

    await expect(page.getByRole("textbox", { name: "Variable 1 key" })).toHaveValue("DATABASE_URL");
    await expect(page.getByRole("textbox", { name: "Variable 2 value" })).toBeVisible();

    await page.getByRole("button", { name: "Add Variable" }).click();
    await expect(page.getByRole("textbox", { name: "Variable 4 key" })).toBeVisible();
    await expectNoAccessibilityViolations(page);
  });

  test("read-only outputs carry descriptive names", async ({ page }) => {
    await openTool(page, "sitemap");

    await expect(page.getByRole("textbox", { name: "Sitemap XML output" })).toHaveValue(/<urlset/);
    await expectNamedControls(page);
  });

  test("invalid JSON in the diff shows an inline error, not output text", async ({ page }) => {
    await openTool(page, "json-diff");

    const original = page.getByRole("textbox", { name: "Original JSON" });
    const modified = page.getByRole("textbox", { name: "Modified JSON" });
    await original.fill('{"name": }');
    await modified.fill('{"name": "Bob"}');
    await page.getByRole("button", { name: "Compare" }).click();

    const error = page.getByRole("alert");
    await expect(error).toContainText("Original JSON is invalid");
    await expect(error).toContainText("Fix the syntax and compare again.");
    await expect(original).toHaveAttribute("aria-invalid", "true");
    await expect(modified).toHaveAttribute("aria-invalid", "false");

    const describedBy = await original.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    await expect(page.locator(`[id="${describedBy}"]`)).toContainText("Original JSON is invalid");
    await expect(page.locator("pre")).toContainText("No diff available until both JSON documents are valid.");

    await original.fill('{"name": "Alice"}');
    await page.getByRole("button", { name: "Compare" }).click();
    await expect(page.getByRole("alert")).toHaveCount(0);
    await expect(page.locator("pre")).toContainText('~ name: "Alice" → "Bob"');
    await expectNoAccessibilityViolations(page);
  });

  test("colour contrast marks only the invalid field", async ({ page }) => {
    await openTool(page, "color-contrast");

    const foreground = page.getByRole("textbox", { name: "Foreground hex color" });
    const background = page.getByRole("textbox", { name: "Background hex color" });
    await foreground.fill("not-a-color");

    await expect(foreground).toHaveAttribute("aria-invalid", "true");
    await expect(background).toHaveAttribute("aria-invalid", "false");
    await expect(page.getByRole("alert")).toContainText("Enter a foreground color");
    await expectNoAccessibilityViolations(page);
  });
});

test.describe("mobile controls", () => {
  test.use({ viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true });

  test("search and filters stay readable and tappable without overflow", async ({ page }) => {
    await page.goto("/tools");

    const search = page.getByRole("textbox", { name: /Search \d+ developer tools/ });
    await expect(search).toBeVisible();
    expect(await search.evaluate((element) => getComputedStyle(element).fontSize)).toBe("16px");

    const allChip = page.getByRole("button", { name: "All", exact: true });
    const chipBox = await allChip.boundingBox();
    expect(chipBox?.height ?? 0).toBeGreaterThanOrEqual(44);

    const star = page.getByRole("button", { name: /Add .* to favorites/ }).first();
    const starBox = await star.boundingBox();
    expect(starBox?.width ?? 0).toBeGreaterThanOrEqual(44);
    expect(starBox?.height ?? 0).toBeGreaterThanOrEqual(44);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("quick search fits mobile and opens a result by touch", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Quick open/ }).tap();
    await searchTools(page).fill("json formatter");
    const result = page.getByRole("option").first();
    await expect(result).toContainText("JSON Formatter");
    expect((await result.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    const dialog = page.getByRole("dialog");
    expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
    await result.tap();
    await expect(page).toHaveURL(/\/tool\/json-formatter$/);
  });

  test("header nav and quick open fit 360px without overflow", async ({ page }) => {
    await page.goto("/security");

    for (const name of ["Agents", "Tools", "Resources", "Skills", "Security", "Social", "Usage"]) {
      const link = page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name });
      await expect(link).toBeVisible();
      const box = await link.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(360);
    }

    const quickOpen = page.getByRole("button", { name: /Quick open/ });
    await expect(quickOpen).toBeVisible();
    const quickBox = await quickOpen.boundingBox();
    expect(quickBox?.width ?? 0).toBeGreaterThanOrEqual(44);
    expect(quickBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect((quickBox?.x ?? 0) + (quickBox?.width ?? 0)).toBeLessThanOrEqual(360);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("GraphQL field toggles and remove action meet the touch target", async ({ page }) => {
    await openTool(page, "graphql-schema");

    const required = page.getByRole("checkbox", { name: "Mark id as required" });
    const requiredTarget = required.locator("xpath=..");
    const requiredBox = await requiredTarget.boundingBox();
    expect(requiredBox?.width ?? 0).toBeGreaterThanOrEqual(44);
    expect(requiredBox?.height ?? 0).toBeGreaterThanOrEqual(44);

    const listTarget = page.getByRole("checkbox", { name: "Mark id as a list" }).locator("xpath=..");
    const listBox = await listTarget.boundingBox();
    expect(listBox?.width ?? 0).toBeGreaterThanOrEqual(44);
    expect(listBox?.height ?? 0).toBeGreaterThanOrEqual(44);

    const remove = page.getByRole("button", { name: "Remove field id" });
    const removeBox = await remove.boundingBox();
    expect(removeBox?.width ?? 0).toBeGreaterThanOrEqual(44);
    expect(removeBox?.height ?? 0).toBeGreaterThanOrEqual(44);

    await expect(required).toBeChecked();
    await requiredTarget.click();
    await expect(required).not.toBeChecked();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the palette does not animate when motion is reduced", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Quick open/ }).click();

    const duration = await page.getByRole("dialog").evaluate((element) => {
      const value = getComputedStyle(element).animationDuration.split(",")[0].trim();
      return value.endsWith("ms") ? Number.parseFloat(value) / 1000 : Number.parseFloat(value);
    });

    expect(duration).toBeLessThan(0.01);
  });
});

test.describe("site footer", () => {
  test("developer credit links to X, GitHub and portfolio", async ({ page }) => {
    await page.goto("/");

    const footer = page.locator("footer");
    await expect(footer.getByRole("heading", { name: "Developer" })).toBeVisible();
    await expect(footer.getByText("Built by Mohamed Askar A")).toBeVisible();

    const xLink = footer.getByRole("link", { name: /@askarthemass on X/ });
    await expect(xLink).toHaveAttribute("href", "https://x.com/askarthemass");
    await expect(xLink).toHaveAttribute("target", "_blank");
    await expect(xLink).toHaveAttribute("rel", /noreferrer/);

    await expect(
      footer.getByRole("link", { name: /@askarthemasss on GitHub/ }),
    ).toHaveAttribute("href", "https://github.com/askarthemasss");
    await expect(footer.getByRole("link", { name: /^Portfolio/ })).toHaveAttribute(
      "href",
      "https://askar-codes.pages.dev",
    );
    await expect(footer.getByRole("link", { name: /Source on GitHub/ })).toHaveAttribute(
      "href",
      "https://github.com/askarthemasss/devtoolbox",
    );

    await expectNoAccessibilityViolations(page);
  });
});
