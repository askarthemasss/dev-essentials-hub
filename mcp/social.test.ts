import { test } from "node:test";
import assert from "node:assert/strict";
import { SocialClient, rateLimitError, type SocialProvider } from "../src/lib/social.ts";
import { callSocialTool, socialToolDefinitions } from "./social.ts";

test("exposes four social tools", () => {
  assert.deepEqual(
    socialToolDefinitions.map((tool) => tool.name),
    ["social_search", "social_comments", "social_transcript", "creator_profile"],
  );
});

test("without MONID_API_KEY returns a clear setup error", async () => {
  const result = await callSocialTool("social_search", { platform: "youtube", query: "angular" }, "");
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error.code, "NO_API_KEY");
});

test("rate limit returns structured error with limit, reset and guidance", async () => {
  const provider: SocialProvider = {
    name: "fake",
    run: async () => rateLimitError("200/day", false, new Date("2026-12-26T12:00:00Z")),
  };
  const result = await callSocialTool(
    "social_search",
    { platform: "reddit", query: "angular" },
    "key",
    new SocialClient(provider),
  );
  assert.equal(result.ok, false);
  if (!result.ok && result.error.code === "RATE_LIMITED") {
    assert.equal(result.error.limit, "200/day");
    assert.equal(result.error.resetAt, "2026-12-27T00:00:00.000Z");
    assert.ok(result.error.retryAfterSeconds > 0);
    assert.match(result.error.guidance, /reset|upgrade/i);
  } else assert.fail("expected RATE_LIMITED");
});
