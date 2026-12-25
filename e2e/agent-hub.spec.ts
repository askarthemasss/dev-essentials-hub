import { expect, test } from "@playwright/test";
import { expectNoAccessibilityViolations, expectNamedControls, watchPageErrors } from "./helpers";

test("Agent Hub is reachable from the home page, filters real capabilities and supports details", async ({ page }) => {
  const errors = watchPageErrors(page);
  await page.goto("/");
  await page.getByRole("link", { name: "Connect an AI agent" }).click();
  await expect(page).toHaveURL(/\/agents$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Agent Hub");
  await expect(page.getByRole("heading", { name: "Remote access is not live" })).toBeVisible();

  await page.getByRole("button", { name: "MCP callable", exact: true }).click();
  await page.getByRole("searchbox", { name: "Search capabilities" }).fill("json_format");
  await expect(page).toHaveURL(/mode=callable/);
  await expect(page).toHaveURL(/q=json_format/);
  const results = page.getByRole("list", { name: "Capability results" });
  await expect(results.getByRole("listitem")).toHaveCount(1);
  await expect(results.getByRole("heading", { name: "Format JSON" })).toBeVisible();
  await results.getByText("Input schema and example call").focus();
  await page.keyboard.press("Enter");
  await expect(results.getByRole("button", { name: "Copy example call" })).toBeVisible();
  await expect(results.getByRole("button", { name: "Copy input schema" })).toBeVisible();
  await expectNoAccessibilityViolations(page);
  await expectNamedControls(page);

  await page.reload();
  await expect(page.getByRole("button", { name: "MCP callable", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("searchbox", { name: "Search capabilities" })).toHaveValue("json_format");
  await page.getByRole("button", { name: "Reference", exact: true }).click();
  await expect(page.getByText("No capabilities match your filters.")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page).toHaveURL(/\/agents$/);
  await expect(page.getByRole("status").filter({ hasText: /entries/ })).toBeVisible();
  await page.getByRole("button", { name: "Browser only", exact: true }).click();
  await expect(page.getByText("MCP can read this tool’s metadata, but cannot execute the browser controls.").first()).toBeVisible();
  await expect(results.getByRole("link", { name: "Open browser tool" }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("copyable stdio configuration matches the local server command", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/agents");
  const copy = page.getByRole("button", { name: "Copy MCP host configuration" });
  await copy.click();
  await expect(page.getByRole("button", { name: "Copied. Copy MCP host configuration" })).toBeVisible();
  const config = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
  expect(config.mcpServers.aitoolbox).toEqual({
    command: "npm",
    args: ["--silent", "--prefix", "/absolute/path/to/devtoolbox", "run", "mcp"],
  });
  await expect(page.getByRole("button", { name: "Copy loopback MCP URL" })).toBeVisible();
});

test("resource catalog browsing is paginated and links to existing directories", async ({ page }) => {
  await page.goto("/agents?mode=reference");
  const results = page.getByRole("list", { name: "Capability results" });
  await expect(results.getByRole("listitem")).toHaveCount(24);
  await expect(results.getByRole("link", { name: /Open source/ }).first()).toHaveAttribute("target", "_blank");
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page).toHaveURL(/page=2/);
  await page.getByRole("button", { name: "Previous" }).click();
  await expect(page).not.toHaveURL(/page=/);
  const references = page.getByRole("region", { name: "MCP resources" });
  await expect(references.getByRole("link", { name: "Agent skills" })).toHaveAttribute("href", "/skills");
  await expect(references.getByRole("link", { name: "Security references" })).toHaveAttribute("href", "/security");
  await expect(references.getByRole("link", { name: "External resources" })).toHaveAttribute("href", "/resources");
});

test.describe("Agent Hub on compact viewports", () => {
  test.use({ viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true });
  test("keeps the header, schemas, copy buttons and page within the viewport", async ({ page }) => {
    await page.goto("/agents?mode=callable&q=json_format");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.getByText("Input schema and example call").click();
    await expect(page.getByRole("button", { name: "Copy input schema" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    const box = await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Agents" }).boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    await expectNoAccessibilityViolations(page);
  });
});
