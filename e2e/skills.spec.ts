import { expect, test } from "@playwright/test";
import { expectNoAccessibilityViolations } from "./helpers";

test.describe("skills directory", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/skills");
    await expect(page.getByRole("heading", { name: "Agent skills" })).toBeVisible();
  });

  test("shows the safety note and exact URLs", async ({ page }) => {
    await expect(page.getByText("Install skills like software")).toBeVisible();
    await expect(page.getByText(/Fake skills copying popular names/)).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Cloudflare security-audit/ }),
    ).toHaveAttribute("href", "https://github.com/cloudflare/security-audit-skill");
    await expect(page.getByRole("link", { name: /frontend-design/ })).toHaveAttribute(
      "href",
      "https://github.com/anthropics/skills/tree/main/skills/frontend-design",
    );
  });

  test("filters by category and search", async ({ page }) => {
    await page.getByRole("button", { name: "Security", exact: true }).click();
    await expect(page.getByRole("region", { name: "Security" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Superpowers/ })).toHaveCount(0);

    await page.getByRole("button", { name: "All", exact: true }).click();
    await page.getByLabel("Search skills").fill("supabase");
    await expect(page.getByRole("link", { name: /Supabase Agent Skills/ })).toBeVisible();
    await expect(page.getByText("1 of 33 skills")).toBeVisible();
  });

  test("copy install command writes the exact URL command", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page
      .getByRole("button", { name: "Copy install command for Cloudflare security-audit" })
      .click();
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toBe("npx skills add https://github.com/cloudflare/security-audit-skill");
  });

  test("has no accessibility violations", async ({ page }) => {
    await expectNoAccessibilityViolations(page);
  });
});
