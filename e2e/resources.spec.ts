import { expect, test } from "@playwright/test";
import { expectNoAccessibilityViolations } from "./helpers";

test.describe("resources directory", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/resources");
    await expect(page.getByRole("heading", { name: "Developer resources" })).toBeVisible();
  });

  test("shows a validation error for an invalid repository", async ({ page }) => {
    await page.getByLabel("GitHub repository").fill("not a repo");

    await expect(page.getByRole("alert")).toContainText("Enter a GitHub repository URL");
    await expect(page.getByLabel("GitHub repository")).toHaveAttribute("aria-invalid", "true");
  });

  test("generates tool links for a valid repository", async ({ page }) => {
    await page.getByLabel("GitHub repository").fill("https://github.com/facebook/react");

    const links = page.getByRole("list", { name: "Tool links for facebook/react" });
    await expect(links.getByRole("link")).toHaveCount(13);
    await expect(links.getByRole("link", { name: /GitDiagram/ })).toHaveAttribute(
      "href",
      "https://gitdiagram.com/facebook/react",
    );
    await expect(page.getByRole("alert")).toHaveCount(0);
  });

  test("filters resources by category", async ({ page }) => {
    await page.getByRole("button", { name: "Performance", exact: true }).click();

    await expect(page.getByRole("button", { name: "Performance", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByRole("region", { name: "Performance" })).toBeVisible();
    await expect(page.getByRole("link", { name: /PageSpeed Insights/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Excalidraw/ })).toHaveCount(0);
  });

  test("category sections have whitespace-free heading ids", async ({ page }) => {
    const section = page.getByRole("region", { name: "IDE & Playgrounds" });
    await expect(section).toBeVisible();
    await expect(section).toHaveAttribute("aria-labelledby", "resources-ide-playgrounds");
    await expect(page.locator("#resources-ide-playgrounds")).toHaveText("IDE & Playgrounds");
  });

  test("shows an empty state when nothing matches", async ({ page }) => {
    await page.getByLabel("Search resources").fill("zzzz-no-such-tool");

    await expect(page.getByText(/No resources match/)).toBeVisible();
    await expect(page.getByText(/^0 of \d+ resources$/)).toBeVisible();
  });

  test("has no accessibility violations", async ({ page }) => {
    await expectNoAccessibilityViolations(page);
  });

  test("filters to the new AI categories", async ({ page }) => {
    await page.getByRole("button", { name: "AI Development Platforms", exact: true }).click();
    await expect(page.getByRole("region", { name: "AI Development Platforms" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Google Antigravity/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Grok Build/ })).toBeVisible();

    await page.getByRole("button", { name: "Personal AI Agents", exact: true }).click();
    await expect(page.getByRole("link", { name: /Meta Muse/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /OpenClaw/ })).toBeVisible();

    await page.getByRole("button", { name: "Free AI APIs", exact: true }).click();
    await expect(page.getByRole("link", { name: /^Groq/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /OpenRouter/ })).toBeVisible();
  });

  test("wrapped category labels official and unofficial entries", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.getByRole("button", { name: "2026 Dev Wrapped (seasonal)", exact: true }).click();

    await expect(page.getByRole("link", { name: /Google AI Studio Wrapped/ })).toHaveAttribute(
      "href",
      "https://ai.studio/wrapped",
    );
    await expect(page.getByText(/Unofficial: popular GitHub/)).toBeVisible();
    await expect(page.getByText(/Your Vercel Wrapped 2026/).first()).toBeVisible();
    await expect(page.getByText(/Your 2026 Lovable Aura is here/).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /LeetCode Rewind/ })).toHaveAttribute(
      "href",
      "https://leetcode.com/rewind/2026/?ref=home-banner",
    );
    await expect(page.getByRole("link", { name: /tokenwrapped/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Agents Wrapped/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /WakaTime/ })).toHaveCount(0);

    await page.getByRole("button", { name: "Copy mail search phrase for Vercel Wrapped" }).click();
    await expect(page.getByRole("button", { name: /Copied\. Copy mail search phrase for Vercel Wrapped/ })).toBeVisible();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(
      "Your Vercel Wrapped 2026",
    );

    await page.getByRole("button", { name: "Copy mail search phrase for Lovable Wrapped" }).click();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(
      "Your 2026 Lovable Aura is here",
    );
  });
});

test.describe("homepage wrapped section", () => {
  test("shows in season and auto-hides after January 2027", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.clock.install({ time: new Date(2026, 11, 23, 12, 0, 0) });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Find your 2026 Dev Wrapped" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Git Wrapped/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /LeetCode Rewind/ })).toHaveAttribute(
      "href",
      "https://leetcode.com/rewind/2026/?ref=home-banner",
    );
    await expect(page.getByRole("link", { name: /tokenwrapped/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Agents Wrapped/ })).toHaveCount(0);
    await page.getByRole("button", { name: "Copy mail search phrase for Lovable Wrapped" }).click();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(
      "Your 2026 Lovable Aura is here",
    );
    // Wrapped is the first prominent section, above the hero heading.
    const wrappedBox = await page.getByRole("heading", { name: "Find your 2026 Dev Wrapped" }).boundingBox();
    const heroBox = await page.getByRole("heading", { name: /tools\. One local workbench/ }).boundingBox();
    expect(wrappedBox && heroBox && wrappedBox.y < heroBox.y).toBe(true);

    await page.clock.setFixedTime(new Date(2027, 1, 1, 12, 0, 0));
    await page.reload();
    await expect(page.getByRole("heading", { name: "Find your 2026 Dev Wrapped" })).toHaveCount(0);
  });
});
