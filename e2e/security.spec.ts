import { expect, test } from "@playwright/test";
import { expectNoAccessibilityViolations } from "./helpers";

test.describe("security directory", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/security");
    await expect(page.getByRole("heading", { name: "Security tools" })).toBeVisible();
  });

  test("shows gh secure hero, checklist and exact URLs", async ({ page }) => {
    await expect(page.getByText("Secure your repo in two minutes")).toBeVisible();
    await expect(page.getByText("gh secure --yes --dry-run")).toBeVisible();
    await expect(page.getByText(/Scan only what you own/)).toBeVisible();
    await expect(page.getByRole("link", { name: /gh-secure/ }).first()).toHaveAttribute(
      "href",
      "https://github.com/GitHubSecurityLab/gh-secure",
    );
    await page.getByLabel("Branch protection on the default branch").check();
    await expect(page.getByText(/1 of 8 done/)).toBeVisible();
  });

  test("filters by category and search", async ({ page }) => {
    await page.getByRole("button", { name: "Secrets", exact: true }).click();
    await expect(page.getByRole("region", { name: "Secrets" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Semgrep/ })).toHaveCount(0);

    await page.getByRole("button", { name: "All", exact: true }).click();
    await page.getByLabel("Search security tools").fill("trufflehog");
    await expect(page.getByRole("link", { name: /TruffleHog/ })).toBeVisible();
    await expect(page.getByText("1 of 20 tools")).toBeVisible();
  });

  test("copy command writes the exact command", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.getByRole("button", { name: "Copy command for Gitleaks" }).click();
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toBe("brew install gitleaks");
  });

  test("has no accessibility violations", async ({ page }) => {
    await expectNoAccessibilityViolations(page);
  });
});
