import { describe, expect, it, vi } from "vitest";
import {
  MonidFreeSocialProvider,
  SocialClient,
  endpointFor,
  rateLimitError,
  type SocialProvider,
} from "./social";

describe("social provider layer", () => {
  it("maps tools to free endpoints and rejects reddit transcripts", () => {
    expect(endpointFor({ tool: "social_search", platform: "youtube", query: "x" })).toBe("/free/youtube/search");
    expect(endpointFor({ tool: "social_transcript", platform: "reddit", query: "x" })).toBeUndefined();
  });

  it("sends maxCost 0 with bearer key and never bills", async () => {
    const fetchFn = vi.fn(async () => new Response(JSON.stringify({ items: [] }), { status: 200 }));
    const provider = new MonidFreeSocialProvider(fetchFn as unknown as typeof fetch);
    const result = await provider.run({ tool: "social_search", platform: "reddit", query: "angular" }, "test-key");
    expect(result.ok).toBe(true);
    const [, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    const body = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(body).toMatchObject({ provider: "sft", endpoint: "/free/reddit/search", maxCost: 0 });
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer test-key");
  });

  it("returns graceful no-key error without calling fetch", async () => {
    const fetchFn = vi.fn();
    const provider = new MonidFreeSocialProvider(fetchFn as unknown as typeof fetch);
    const result = await provider.run({ tool: "social_search", platform: "reddit", query: "x" }, "  ");
    expect(result.ok).toBe(false);
    if (!result.ok) expect((result as {error:{code:string}}).error.code).toBe("NO_API_KEY");
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("turns HTTP 429 into a structured rate-limit error with reset and guidance", async () => {
    const fetchFn = vi.fn(async () => new Response("slow down", { status: 429, headers: { "retry-after": "120" } }));
    const provider = new MonidFreeSocialProvider(fetchFn as unknown as typeof fetch);
    const result = await provider.run({ tool: "social_search", platform: "tiktok", query: "x" }, "k");
    expect(result.ok).toBe(false);
    if (!result.ok && "error" in result && result.error.code === "RATE_LIMITED") {
      expect(result.error.limit).toBe("50/hour");
      expect(result.error.retryAfterSeconds).toBeGreaterThan(0);
      expect(result.error.message).toContain("50 social calls per hour");
      expect(result.error.guidance).toContain("reset");
    } else throw new Error("expected rate limit error");
  });

  it("rateLimitError names the daily limit and UTC reset", () => {
    const err = rateLimitError("200/day", true, new Date("2026-12-26T23:00:00Z"));
    expect(err.error.limit).toBe("200/day");
    expect(err.error.resetAt).toBe("2026-12-27T00:00:00.000Z");
    expect(err.error.cachedResultsAvailable).toBe(true);
    expect(err.error.guidance).toContain("Cached results");
  });

  it("caches identical requests and counts usage once", async () => {
    let calls = 0;
    const provider: SocialProvider = {
      name: "fake",
      run: async (request) => {
        calls += 1;
        return { ok: true, tool: request.tool, platform: request.platform, endpoint: "/free/reddit/search", cached: false, data: { calls } };
      },
    };
    const client = new SocialClient(provider);
    const req = { tool: "social_search", platform: "reddit", query: "angular" } as const;
    const first = await client.run(req, "k");
    const second = await client.run(req, "k");
    expect(calls).toBe(1);
    expect(first.ok && first.cached).toBe(false);
    expect(second.ok && second.cached).toBe(true);
    expect(client.usage().todayUtc).toBe(1);
  });

  it("blocks locally at 50/hour with popup-ready error", async () => {
    const provider: SocialProvider = {
      name: "fake",
      run: async (request) => ({ ok: true, tool: request.tool, platform: request.platform, endpoint: "/x", cached: false, data: {} }),
    };
    const client = new SocialClient(provider);
    for (let i = 0; i < 50; i += 1) {
      await client.run({ tool: "social_search", platform: "reddit", query: `q${i}` }, "k");
    }
    const blocked = await client.run({ tool: "social_search", platform: "reddit", query: "one-more" }, "k");
    expect(blocked.ok).toBe(false);
    if (!blocked.ok && "error" in blocked) {
      expect(blocked.error.code).toBe("RATE_LIMITED");
      if (blocked.error.code === "RATE_LIMITED") expect(blocked.error.limit).toBe("50/hour");
    }
  });
});
