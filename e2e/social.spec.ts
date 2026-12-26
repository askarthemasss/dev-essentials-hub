import { expect, test } from "@playwright/test";
import { expectNoAccessibilityViolations } from "./helpers";

test.describe("social page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/social");
    await expect(page.getByRole("heading", { name: "Social data" })).toBeVisible();
  });

  test("shows full details: limits, tools, endpoints, MCP", async ({ page }) => {
    await expect(page.getByText(/17 free endpoints/).first()).toBeVisible();
    await expect(page.getByText(/not official Reddit/)).toBeVisible();
    for (const name of ["social_search", "social_comments", "social_transcript", "creator_profile"]) {
      await expect(page.getByRole("heading", { name })).toBeVisible();
    }
    await expect(page.getByText("/free/youtube/transcript")).toBeVisible();
    await expect(page.getByText("MONID_API_KEY").first()).toBeVisible();
    await expect(page.getByText(/never bill your wallet/)).toBeVisible();
  });

  test("no-key run shows graceful setup error", async ({ page }) => {
    await page.getByLabel("Query / id / handle").fill("angular signals");
    await page.getByRole("button", { name: "Run", exact: true }).click();
    await expect(page.getByRole("alert")).toContainText("No Monid API key configured");
  });

  test("429 opens rate-limit popup with limit, reset countdown and guidance", async ({ page }) => {
    await page.route("**/v1/run", (route) => {
      if (route.request().method() === "OPTIONS") {
        return route.fulfill({
          status: 204,
          headers: {
            "access-control-allow-origin": "*",
            "access-control-allow-headers": "authorization, content-type",
            "access-control-allow-methods": "POST",
          },
        });
      }
      return route.fulfill({
        status: 429,
        headers: { "retry-after": "120", "access-control-allow-origin": "*", "access-control-expose-headers": "retry-after" },
        body: "slow down",
      });
    });
    await page.getByLabel("Monid API key").fill("test-key");
    await page.getByLabel("Query / id / handle").fill("angular signals");
    await page.getByRole("button", { name: "Run", exact: true }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Rate limit reached");
    await expect(dialog).toContainText("50/hour free calls");
    await expect(dialog).toContainText(/retry in \d+m \d+s/);
    await expect(dialog).toContainText("No charge was made");
    await page.getByRole("button", { name: "Got it" }).click();
    await expect(dialog).toBeHidden();
  });

  test("mobile header keeps Social link reachable without overflow", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/social");
    await expect(page.getByRole("link", { name: "Social", exact: true })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("has no accessibility violations", async ({ page }) => {
    await expectNoAccessibilityViolations(page);
  });
});
