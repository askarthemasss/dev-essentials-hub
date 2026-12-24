import { expect, test } from "@playwright/test";
import { openTool } from "./helpers";

const remote = "https://image-preview.example.test/pixel.svg";
const data = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";

test("Markdown preview does not request remote images until explicitly enabled", async ({ page }) => {
  let requests = 0;
  await page.route("https://image-preview.example.test/**", async (route) => {
    requests++;
    await route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>' });
  });
  await openTool(page, "markdown-preview");
  await page.getByLabel("Markdown", { exact: true }).fill(`![Remote image](${remote})\n\n![Data image](${data})\n\n<img alt="Local image" src="/og-image.png" srcset="${remote} 2x" style="background-image:url(${remote})">`);
  await expect(page.getByAltText("Remote image")).not.toHaveAttribute("src", remote);
  await expect(page.getByAltText("Data image")).toHaveAttribute("src", data);
  await expect(page.getByAltText("Local image")).not.toHaveAttribute("srcset", /.+/);
  await expect(page.getByAltText("Local image")).not.toHaveAttribute("style", /.+/);
  expect(requests).toBe(0);
  await page.getByRole("checkbox", { name: "Load external images" }).check();
  await expect(page.getByAltText("Remote image")).toHaveAttribute("src", remote);
  await expect.poll(() => requests).toBeGreaterThan(0);
  await page.getByRole("checkbox", { name: "Load external images" }).uncheck();
  await expect(page.getByAltText("Remote image")).not.toHaveAttribute("src", remote);
});

test("Open Graph preview blocks remote images and retains the generated URL", async ({ page }) => {
  let requests = 0;
  await page.route("https://image-preview.example.test/**", async (route) => {
    requests++;
    await route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>' });
  });
  await openTool(page, "og-preview");
  const imageUrl = page.getByLabel("Image URL");
  await imageUrl.fill(remote);
  await expect(page.getByText("Image loading is blocked.", { exact: false })).toBeVisible();
  await expect(page.getByLabel("Generated tags")).toHaveValue(new RegExp(remote));
  expect(requests).toBe(0);
  await page.getByRole("checkbox", { name: "Load external images" }).check();
  await expect(page.getByAltText("Social preview image for My Page")).toHaveAttribute("src", remote);
  await expect.poll(() => requests).toBeGreaterThan(0);
  await page.getByRole("checkbox", { name: "Load external images" }).uncheck();
  await imageUrl.fill(data);
  await expect(page.getByAltText("Social preview image for My Page")).toHaveAttribute("src", data);
});
