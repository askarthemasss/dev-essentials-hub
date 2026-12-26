import { describe, expect, it, vi } from "vitest";
import {
  MonidFreeSocialProvider,
  SocialClient,
  endpointFor,
  rateLimitError,
  buildCompositeInput,
  validateSocialRequest,
  type SocialProvider,
} from "./social";
const req = {
  tool: "social_search",
  platform: "reddit",
  query: "angular",
  limit: 10,
} as const;
const endpoint = "/free/reddit/search";
const meta = {
  provider: "sft",
  endpoint,
  tags: ["free"],
  price: { type: "PER_CALL", amount: { value: 0, currency: "USD" } },
  input: {
    body: {
      type: "object",
      properties: {
        query: { type: "string" },
        limit: { type: "integer", minimum: 1, maximum: 10 },
      },
      required: ["query"],
    },
  },
};
const completed = {
  status: "COMPLETED",
  outcome: "SUCCEEDED",
  provider: "sft",
  endpoint,
  providerResponse: { httpStatus: 200 },
  cost: { value: 0, currency: "USD" },
  output: { items: [] },
};
const json = (body: unknown, init: ResponseInit = { status: 200 }) =>
  new Response(JSON.stringify(body), init);
const fakeProvider = (run?: SocialProvider["run"]): SocialProvider => ({
  name: "fake",
  run:
    run ??
    (async (request) => ({
      ok: true,
      tool: request.tool,
      platform: request.platform,
      endpoint,
      cached: false,
      data: {},
    })),
});
describe("social provider layer", () => {
  it("maps only allowed endpoints and validates request arguments", () => {
    expect(endpointFor(req)).toBe(endpoint);
    expect(
      endpointFor({
        tool: "social_transcript",
        platform: "reddit",
        query: "id",
      }),
    ).toBeUndefined();
    expect(
      validateSocialRequest("social_search", {
        platform: "reddit",
        query: "x",
        limit: 0,
      }),
    ).toMatchObject({ ok: false });
    expect(
      validateSocialRequest("social_search", {
        platform: "reddit",
        query: "x",
        limit: 1.5,
      }),
    ).toMatchObject({ ok: false });
    expect(
      validateSocialRequest("social_search", {
        platform: "reddit",
        query: "x",
        other: true,
      }),
    ).toMatchObject({ ok: false });
    expect(
      validateSocialRequest("social_comments", {
        platform: "reddit",
        query: "https://example.com/post",
      }),
    ).toMatchObject({ ok: false });
    expect(
      validateSocialRequest("social_comments", {
        platform: "reddit",
        query: "https://www.reddit.com/r/dev/comments/abc",
      }),
    ).toMatchObject({ tool: "social_comments" });
  });
  it("inspects live price and schema and sends composite body with a zero cost cap", async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json(meta))
      .mockResolvedValueOnce(json(completed));
    const result = await new MonidFreeSocialProvider(fetchFn).run(
      req,
      "fixture",
    );
    expect(result).toMatchObject({ ok: true, data: { items: [] } });
    expect(fetchFn.mock.calls.map((x) => x[0])).toEqual([
      "https://api.monid.ai/v1/inspect",
      "https://api.monid.ai/v1/run",
    ]);
    const init = fetchFn.mock.calls[1][1]!;
    expect(JSON.parse(String(init.body))).toEqual({
      provider: "sft",
      endpoint,
      maxCost: 0,
      input: { body: { query: "angular", limit: 10 } },
    });
    expect(init.headers).toMatchObject({ Authorization: "Bearer fixture" });
    expect(init.redirect).toBe("error");
  });
  it("accepts empty unused inspected parameter locations", () => {
    expect(buildCompositeInput(req, {...meta.input, pathParams:{}, queryParams:{type:"object"}})).toEqual({body:{query:"angular",limit:10}});
    expect(buildCompositeInput(req, {...meta.input, pathParams:{required:["id"]}})).toBeUndefined();
    expect(buildCompositeInput(req, {...meta.input, queryParams:{type:"string"}})).toBeUndefined();
  });
  it("places known identifier aliases in inspected query/path locations and refuses incompatible fields", () => {
    const request = {
      tool: "social_comments",
      platform: "youtube",
      query: "abc",
    } as const;
    expect(
      buildCompositeInput(request, {
        queryParams: {
          properties: { video_id: { type: "string" } },
          required: ["video_id"],
        },
      }),
    ).toEqual({ queryParams: { video_id: "abc" } });
    expect(
      buildCompositeInput(
        { tool: "creator_profile", platform: "reddit", query: "NASA" },
        {
          pathParams: {
            properties: { handle: { type: "string" } },
            required: ["handle"],
          },
        },
      ),
    ).toEqual({ pathParams: { handle: "NASA" } });
    expect(
      buildCompositeInput(request, {
        body: {
          properties: { unknown: { type: "string" } },
          required: ["unknown"],
        },
      }),
    ).toBeUndefined();
    expect(
      buildCompositeInput({ ...req, limit: 11 }, meta.input),
    ).toBeUndefined();
  });
  it("fails closed for nonzero, per-result, or unverified prices and schema mismatches", async () => {
    for (const fixture of [
      {
        ...meta,
        price: { type: "PER_CALL", amount: { value: 1, currency: "USD" } },
      },
      {
        ...meta,
        price: { type: "PER_RESULT", amount: { value: 0, currency: "USD" } },
      },
      { ...meta, input: {} },
      { ...meta, tags: [] },
    ]) {
      const fetchFn = vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(json(fixture));
      expect(
        await new MonidFreeSocialProvider(fetchFn).run(req, "fixture"),
      ).toMatchObject({ ok: false });
      expect(fetchFn).toHaveBeenCalledTimes(1);
    }
  });
  it("does not fetch without key", async () => {
    const fetchFn = vi.fn<typeof fetch>();
    expect(
      await new MonidFreeSocialProvider(fetchFn).run(req, "  "),
    ).toMatchObject({ ok: false, error: { code: "NO_API_KEY" } });
    expect(fetchFn).not.toHaveBeenCalled();
  });
  it("does not report blocked, pending, malformed, failed, or nonzero-cost responses as success", async () => {
    for (const output of [
      json({ status: "BLOCKED" }),
      json({ status: "READY" }, { status: 202 }),
      new Response("not JSON"),
      json({ ...completed, providerResponse: { httpStatus: 404 } }),
      json({ ...completed, cost: { value: 0.0001, currency: "USD" } }),
    ]) {
      const fn = vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(json(meta))
        .mockResolvedValueOnce(output);
      expect(
        await new MonidFreeSocialProvider(fn).run(req, "fixture"),
      ).toMatchObject({ ok: false });
    }
  });
  it("bounds streaming responses and rejects a response that exceeds the cap", async () => {
    const fn = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json(meta))
      .mockResolvedValueOnce(
        json({ ...completed, output: "x".repeat(300_000) }),
      );
    expect(
      await new MonidFreeSocialProvider(fn).run(req, "fixture"),
    ).toMatchObject({ ok: false });
  });
  it("uses Retry-After seconds, HTTP date, and unknown reset instead of guessing", async () => {
    const now = Date.parse("2026-12-26T12:05:00Z");
    for (const [header, expected] of [
      ["120", 120],
      ["Sat, 26 Dec 2026 12:07:00 GMT", 120],
      [null, null],
    ] as const) {
      const fn = vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(json(meta))
        .mockResolvedValueOnce(
          new Response("", {
            status: 429,
            headers: header ? { "retry-after": header } : {},
          }),
        );
      expect(
        await new MonidFreeSocialProvider(fn, () => now).run(req, "fixture"),
      ).toMatchObject({
        ok: false,
        error: {
          code: "RATE_LIMITED",
          limit: "unknown",
          retryAfterSeconds: expected,
        },
      });
    }
  });
  it("aborts an outstanding request", async () => {
    vi.useFakeTimers();
    try {
      const fn = vi.fn<typeof fetch>(
        (_input, init) =>
          new Promise<Response>((_resolve, reject) =>
            init?.signal?.addEventListener(
              "abort",
              () => reject(new Error("aborted")),
              { once: true },
            ),
          ),
      );
      const result = new MonidFreeSocialProvider(fn).run(req, "fixture");
      await vi.advanceTimersByTimeAsync(31_000);
      expect(await result).toMatchObject({
        ok: false,
        error: { code: "NETWORK" },
      });
    } finally {
      vi.useRealTimers();
    }
  });
  it("daily reset is UTC midnight", () => {
    expect(
      rateLimitError("200/day", false, new Date("2026-12-26T23:00:00Z")).error
        .resetAt,
    ).toBe("2026-12-27T00:00:00.000Z");
  });
  it("deduplicates queued requests and isolates changed or cleared credentials", async () => {
    const run = vi.fn<SocialProvider["run"]>(async (request, key) => ({
      ok: true,
      tool: request.tool,
      platform: request.platform,
      endpoint,
      cached: false,
      data: key === "a" ? "first" : "second",
    }));
    const client = new SocialClient(fakeProvider(run));
    const all = await Promise.all([client.run(req, "a"), client.run(req, "a")]);
    expect(run).toHaveBeenCalledTimes(1);
    expect(all[1]).toMatchObject({ cached: true });
    expect(await client.run(req, "b")).toMatchObject({
      data: "second",
      cached: false,
    });
    expect(await client.run(req, "")).toMatchObject({
      ok: false,
      error: { code: "NO_API_KEY" },
    });
    expect(run).toHaveBeenCalledTimes(2);
  });
  it("discards an in-flight result when the credential changes", async () => {
    let finish: (
      value: Awaited<ReturnType<SocialProvider["run"]>>,
    ) => void = () => {};
    const run = vi.fn<SocialProvider["run"]>(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    const client = new SocialClient(fakeProvider(run));
    const pending = client.run(req, "a");
    await Promise.resolve();
    await client.run(req, "");
    finish({
      ok: true,
      tool: req.tool,
      platform: req.platform,
      endpoint,
      cached: false,
      data: "old",
    });
    expect(await pending).toMatchObject({ ok: false });
  });
  it("refuses expired queued work before consuming provider allowance", async () => {
    let now=0;
    let finish:(value:Awaited<ReturnType<SocialProvider["run"]>>)=>void=()=>{};
    const run=vi.fn<SocialProvider["run"]>(()=>new Promise(resolve=>{finish=resolve;}));
    const client=new SocialClient(fakeProvider(run),600000,()=>now);
    const first=client.run(req,"fixture");
    await Promise.resolve();
    const later=client.run({...req,query:"different"},"fixture");
    now=6000;
    finish({ok:true,tool:req.tool,platform:req.platform,endpoint,cached:false,data:{}});
    expect(await first).toMatchObject({ok:true});
    expect(await later).toMatchObject({ok:false,error:{code:"BUSY"}});
    expect(run).toHaveBeenCalledTimes(1);
  });
  it("honors the actual oldest rolling-hour attempt, including failed attempts", async () => {
    let now = Date.parse("2026-12-26T12:05:00Z");
    const client = new SocialClient(fakeProvider(), 600000, () => now);
    for (let i = 0; i < 50; i++)
      await client.run({ ...req, query: String(i) }, "k");
    expect(await client.run(req, "k")).toMatchObject({
      ok: false,
      error: { limit: "50/hour", resetAt: "2026-12-26T13:05:00.000Z" },
    });
    now += 3600_000;
    expect(await client.run(req, "k")).toMatchObject({ ok: true });
  });
  it("limits queued work and preserves provider cooldown instead of calling again", async () => {
    const now = Date.parse("2026-12-26T12:05:00Z");
    const run = vi.fn<SocialProvider["run"]>(async () =>
      rateLimitError("unknown", false, new Date(now), new Date(now + 120_000)),
    );
    const client = new SocialClient(fakeProvider(run), 600000, () => now);
    expect(await client.run(req, "k")).toMatchObject({
      error: { retryAfterSeconds: 120 },
    });
    expect(await client.run({ ...req, query: "another" }, "k")).toMatchObject({
      error: { retryAfterSeconds: 120 },
    });
    expect(run).toHaveBeenCalledTimes(1);
  });
});
