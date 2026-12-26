/**
 * Social data provider layer.
 *
 * One stable tool interface (social_search / social_comments /
 * social_transcript / creator_profile) over a swappable provider.
 * Today: Monid Free Social API (provider "sft", $0 endpoints).
 * Later: a paid Monid catalog endpoint or an official platform API can
 * implement SocialProvider without changing tool names or inputs.
 *
 * Honest limits: these are NOT official Reddit/TikTok/YouTube APIs.
 * Free allowance is 50 social calls/hour and 200/day per workspace,
 * resetting 00:00 UTC, and Monid may change pricing at any time.
 * Calls are sent with maxCost 0 so a free call can never bill a wallet.
 */
export type SocialPlatform = "reddit" | "tiktok" | "youtube";
export type SocialToolName =
  | "social_search"
  | "social_comments"
  | "social_transcript"
  | "creator_profile";

export interface SocialRequest {
  tool: SocialToolName;
  platform: SocialPlatform;
  /** Search query, post/video id or URL, or creator handle, per tool. */
  query: string;
  limit?: number;
}

export interface SocialResult {
  ok: true;
  tool: SocialToolName;
  platform: SocialPlatform;
  endpoint: string;
  cached: boolean;
  data: unknown;
  error?: never;
}

export interface SocialRateLimitError {
  ok: false;
  error: {
    code: "RATE_LIMITED";
    message: string;
    /** Which free allowance was hit. */
    limit: "50/hour" | "200/day" | "unknown";
    /** ISO time the allowance resets. */
    resetAt: string;
    retryAfterSeconds: number;
    cachedResultsAvailable: boolean;
    guidance: string;
  };
}

export interface SocialError {
  ok: false;
  error: { code: "UNSUPPORTED" | "NO_API_KEY" | "NETWORK" | "BAD_API_KEY" | "PROVIDER_ERROR"; message: string; guidance?: string };
}

export type SocialResponse = SocialResult | SocialRateLimitError | SocialError;

export interface SocialProvider {
  readonly name: string;
  run(request: SocialRequest, apiKey: string): Promise<SocialResponse>;
}

export const FREE_LIMITS = { perHour: 50, perDay: 200, allFreePerDay: 300 } as const;

/** Endpoint map: tool + platform -> Monid catalog endpoint. */
export const SOCIAL_ENDPOINTS: Record<SocialToolName, Partial<Record<SocialPlatform, string>>> = {
  social_search: {
    reddit: "/free/reddit/search",
    tiktok: "/free/tiktok/search",
    youtube: "/free/youtube/search",
  },
  social_comments: {
    reddit: "/free/reddit/comments",
    tiktok: "/free/tiktok/comments",
    youtube: "/free/youtube/comments",
  },
  social_transcript: {
    tiktok: "/free/tiktok/transcript",
    youtube: "/free/youtube/transcript",
  },
  creator_profile: {
    reddit: "/free/reddit/user",
    tiktok: "/free/tiktok/profile",
    youtube: "/free/youtube/channel",
  },
};

export function endpointFor(request: SocialRequest): string | undefined {
  return SOCIAL_ENDPOINTS[request.tool]?.[request.platform];
}

export function nextUtcMidnight(now = new Date()): Date {
  const reset = new Date(now);
  reset.setUTCHours(24, 0, 0, 0);
  return reset;
}

export function nextUtcHour(now = new Date()): Date {
  const reset = new Date(now);
  reset.setUTCMinutes(60, 0, 0);
  return reset;
}

export function rateLimitError(
  limit: "50/hour" | "200/day" | "unknown",
  cachedResultsAvailable: boolean,
  now = new Date(),
): SocialRateLimitError {
  const reset = limit === "50/hour" ? nextUtcHour(now) : nextUtcMidnight(now);
  const retryAfterSeconds = Math.max(1, Math.ceil((reset.getTime() - now.getTime()) / 1000));
  const label =
    limit === "50/hour"
      ? "the free limit of 50 social calls per hour"
      : limit === "200/day"
        ? "the free limit of 200 social calls per day"
        : "a free-tier rate limit";
  return {
    ok: false,
    error: {
      code: "RATE_LIMITED",
      message: `Rate limit reached: you have used ${label}. No charge was made.`,
      limit,
      resetAt: reset.toISOString(),
      retryAfterSeconds,
      cachedResultsAvailable,
      guidance: cachedResultsAvailable
        ? "Cached results for this exact request are still shown. Wait for the reset, narrow the query, or upgrade the provider plan for higher limits."
        : "Wait for the reset time, try a narrower query later, or upgrade the provider plan for higher limits. Repeating the same request will not use extra allowance once cached.",
    },
  };
}

type FetchFn = typeof fetch;

/** Monid Free Social API provider. Key is supplied by the caller, never stored here. */
export class MonidFreeSocialProvider implements SocialProvider {
  readonly name = "monid-free-social";
  private readonly fetchFn: FetchFn;
  constructor(fetchFn?: FetchFn) { this.fetchFn = fetchFn ?? ((...args) => fetch(...args)); }

  async run(request: SocialRequest, apiKey: string): Promise<SocialResponse> {
    const endpoint = endpointFor(request);
    if (!endpoint) {
      return {
        ok: false,
        error: {
          code: "UNSUPPORTED",
          message: `${request.tool} is not available for ${request.platform}.`,
          guidance: "Transcripts are available for TikTok and YouTube only.",
        },
      };
    }
    if (!apiKey.trim()) {
      return {
        ok: false,
        error: {
          code: "NO_API_KEY",
          message: "No Monid API key configured.",
          guidance:
            "Create a free key at monid.ai (no card), then paste it on the Social page or set MONID_API_KEY for the MCP server.",
        },
      };
    }
    let response: Response;
    try {
      response = await this.fetchFn("https://api.monid.ai/v1/run", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey.trim()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          provider: "sft",
          endpoint,
          // maxCost 0: only $0 free endpoints can run, wallet is never billed.
          maxCost: 0,
          input: { query: request.query, ...(request.limit ? { limit: request.limit } : {}) },
        }),
      });
    } catch {
      return {
        ok: false,
        error: {
          code: "NETWORK",
          message: "Could not reach the social data provider.",
          guidance: "Check your connection and retry. No allowance is used by a failed connection.",
        },
      };
    }
    if (response.status === 429) {
      const retryAfter = Number(response.headers.get("retry-after"));
      const limit = retryAfter > 3600 ? "200/day" : retryAfter > 0 ? "50/hour" : "unknown";
      return rateLimitError(limit, false);
    }
    if (response.status === 401 || response.status === 403) {
      return {
        ok: false,
        error: {
          code: "BAD_API_KEY",
          message: "The provider rejected the API key.",
          guidance: "Check the key is copied completely, or create a new free key at monid.ai.",
        },
      };
    }
    if (!response.ok) {
      return {
        ok: false,
        error: {
          code: "PROVIDER_ERROR",
          message: `Provider returned HTTP ${response.status}.`,
          guidance: "Retry once. If it persists, the endpoint may have changed; check monid.ai status.",
        },
      };
    }
    const data: unknown = await response.json().catch(() => null);
    return { ok: true, tool: request.tool, platform: request.platform, endpoint, cached: false, data };
  }
}

interface CacheEntry { at: number; result: SocialResult }

/**
 * Cache + serial queue + local usage counter in front of a provider.
 * Identical requests inside the TTL never spend allowance. The counter
 * mirrors the free limits so the UI can warn before the provider does.
 */
export class SocialClient {
  private cache = new Map<string, CacheEntry>();
  private queue: Promise<unknown> = Promise.resolve();
  private calls: number[] = [];

  private readonly provider: SocialProvider;
  private readonly ttlMs: number;
  private readonly now: () => number;
  constructor(provider: SocialProvider, ttlMs = 10 * 60 * 1000, now: () => number = Date.now) {
    this.provider = provider;
    this.ttlMs = ttlMs;
    this.now = now;
  }

  usage(): { lastHour: number; todayUtc: number; perHour: number; perDay: number } {
    const now = this.now();
    const midnight = new Date(now); midnight.setUTCHours(0, 0, 0, 0);
    return {
      lastHour: this.calls.filter((t) => now - t < 3600_000).length,
      todayUtc: this.calls.filter((t) => t >= midnight.getTime()).length,
      perHour: FREE_LIMITS.perHour,
      perDay: FREE_LIMITS.perDay,
    };
  }

  hasCached(request: SocialRequest): boolean {
    const hit = this.cache.get(JSON.stringify(request));
    return !!hit && this.now() - hit.at < this.ttlMs;
  }

  run(request: SocialRequest, apiKey: string): Promise<SocialResponse> {
    const key = JSON.stringify(request);
    const hit = this.cache.get(key);
    if (hit && this.now() - hit.at < this.ttlMs) {
      return Promise.resolve({ ...hit.result, cached: true });
    }
    const task = this.queue.then(async (): Promise<SocialResponse> => {
      const usage = this.usage();
      if (usage.todayUtc >= FREE_LIMITS.perDay) return rateLimitError("200/day", this.hasCached(request), new Date(this.now()));
      if (usage.lastHour >= FREE_LIMITS.perHour) return rateLimitError("50/hour", this.hasCached(request), new Date(this.now()));
      const result = await this.provider.run(request, apiKey);
      if (result.ok) {
        this.calls.push(this.now());
        this.cache.set(key, { at: this.now(), result });
      } else if (!result.ok && result.error.code === "RATE_LIMITED") {
        // Attach cache availability so the popup can point at shown results.
        return rateLimitError(
          (result as SocialRateLimitError).error.limit,
          this.cache.has(key),
          new Date(this.now()),
        );
      }
      return result;
    });
    this.queue = task.catch(() => undefined);
    return task;
  }
}
