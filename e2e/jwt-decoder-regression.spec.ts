import { Buffer } from "node:buffer";
import { expect, test } from "@playwright/test";
import { openTool } from "./helpers";

const header = Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url");
const tokenWith = (payload: Record<string, unknown>) =>
  `${header}.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.`;

test("JWT decoder rejects invalid UTF-8 segments and retains valid Unicode", async ({ page }) => {
  await openTool(page, "jwt-decoder");
  const input = page.getByRole("textbox", { name: "JWT token" });
  const invalidPayload = Buffer.concat([
    Buffer.from('{"name":"'), Buffer.from([0xc3]), Buffer.from('"}'),
  ]).toString("base64url");
  await input.fill(`${header}.${invalidPayload}.`);
  await expect(page.getByRole("alert")).toContainText("Invalid UTF-8");
  await expect(page.getByRole("heading", { name: "Payload", exact: true })).toHaveCount(0);
  await input.fill(tokenWith({ name: "héllo 世界 �" }));
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page.getByText(/héllo 世界 �/)).toBeVisible();
  await expect(page.getByText(/Decoding does not verify the signature/)).toBeVisible();
});

test("JWT decoder warns for unrepresentable or incorrectly typed expiration and recovers", async ({ page }) => {
  await openTool(page, "jwt-decoder");
  const input = page.getByRole("textbox", { name: "JWT token" });
  for (const exp of [Number.MAX_SAFE_INTEGER, -Number.MAX_SAFE_INTEGER, "123", null]) {
    await input.fill(tokenWith({ exp }));
    await expect(page.getByRole("alert")).toContainText("Invalid expiration claim");
    await expect(page.getByRole("alert")).toContainText("Expiration status is unknown");
    await expect(page.getByText(/^Expires:|^Expired:/)).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Payload", exact: true })).toBeVisible();
    await expect(page.getByText(/Decoding does not verify the signature/)).toBeVisible();
  }
  await input.fill(tokenWith({ exp: 0 }));
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page.getByText("Expired: Thu, 01 Jan 1970 00:00:00 GMT")).toBeVisible();
  await input.fill(tokenWith({ exp: 4_102_444_800.5 }));
  await expect(page.getByText(/^Expires:/)).toBeVisible();
  await expect(page.getByText("Invalid Date", { exact: false })).toHaveCount(0);
  await input.fill(tokenWith({ sub: "no expiry" }));
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page.getByText(/^Expires:|^Expired:/)).toHaveCount(0);
});
