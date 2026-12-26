/** Explicit opt-in, free-only social data provider for local execution.
 * Monid inspect supplies the current parameter locations and price. Never
 * invent an undocumented provider request or fall back to a paid endpoint.
 * https://monid.ai/docs/api-reference/inspect/get-full-endpoint-details
 * https://monid.ai/docs/api-reference/runs/start-an-endpoint-run
 */
import { boundJson, has, isObject, sizeInBytes } from "./structuredData.ts";

export type SocialPlatform = "reddit" | "tiktok" | "youtube";
export type SocialToolName =
  "social_search" | "social_comments" | "social_transcript" | "creator_profile";
export interface SocialRequest {
  tool: SocialToolName;
  platform: SocialPlatform;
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
    limit: "50/hour" | "200/day" | "unknown";
    resetAt: string | null;
    retryAfterSeconds: number | null;
    cachedResultsAvailable: boolean;
    guidance: string;
  };
}
export interface SocialError {
  ok: false;
  error: {
    code:
      | "UNSUPPORTED"
      | "NO_API_KEY"
      | "NETWORK"
      | "BAD_API_KEY"
      | "PROVIDER_ERROR"
      | "INVALID_INPUT"
      | "BLOCKED"
      | "FREE_ONLY"
      | "LIMIT"
      | "BUSY"
      | "PENDING";
    message: string;
    guidance?: string;
  };
}
export type SocialResponse = SocialResult | SocialRateLimitError | SocialError;
export interface SocialProvider {
  readonly name: string;
  run(request: SocialRequest, apiKey: string): Promise<SocialResponse>;
}
export const FREE_LIMITS = {
  perHour: 50,
  perDay: 200,
  allFreePerDay: 300,
} as const;
export const MAX_SOCIAL_RESULT_BYTES = 128 * 1024;
const MAX_RESPONSE_BYTES = 256 * 1024;
const MAX_CACHE_ENTRIES = 32;
const MAX_QUEUE = 8;
const TIMEOUT_MS = 30_000;
const MAX_QUEUE_WAIT_MS = 5_000;
/** Upper bound before a queued request finishes or is refused; used by local transports. */
export const SOCIAL_EXECUTION_BUDGET_MS = TIMEOUT_MS + MAX_QUEUE_WAIT_MS;
export const SOCIAL_ENDPOINTS: Record<
  SocialToolName,
  Partial<Record<SocialPlatform, string>>
> = {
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
const PLATFORMS = ["reddit", "tiktok", "youtube"] as const;
const SOCIAL_HOSTS: Record<SocialPlatform, readonly string[]> = {
  reddit: ["reddit.com", "redd.it"],
  tiktok: ["tiktok.com"],
  youtube: ["youtube.com", "youtu.be"],
};
export function endpointFor(request: SocialRequest): string | undefined {
  return has(SOCIAL_ENDPOINTS, request.tool) &&
    PLATFORMS.includes(request.platform)
    ? SOCIAL_ENDPOINTS[request.tool][request.platform]
    : undefined;
}
export function socialError(
  code: SocialError["error"]["code"],
  message: string,
  guidance?: string,
): SocialError {
  return {
    ok: false,
    error: { code, message, ...(guidance ? { guidance } : {}) },
  };
}
export function validateSocialRequest(
  tool: unknown,
  args: unknown,
): SocialRequest | SocialError {
  if (
    typeof tool !== "string" ||
    !has(SOCIAL_ENDPOINTS, tool) ||
    !isObject(args) ||
    Object.keys(args).some(
      (key) => !["platform", "query", "limit"].includes(key),
    ) ||
    typeof args.platform !== "string" ||
    !PLATFORMS.includes(args.platform as SocialPlatform) ||
    typeof args.query !== "string"
  )
    return socialError(
      "INVALID_INPUT",
      "Choose a supported tool, platform and query.",
    );
  const name = tool as SocialToolName;
  const platform = args.platform as SocialPlatform;
  const query = args.query.trim();
  if (
    !query ||
    query.length >
      (name === "social_search" || name === "creator_profile" ? 300 : 500)
  )
    return socialError(
      "INVALID_INPUT",
      "Enter a non-empty query within the tool's character limit.",
    );
  if (
    has(args, "limit") &&
    ((name !== "social_search" && name !== "social_comments") ||
      typeof args.limit !== "number" ||
      !Number.isSafeInteger(args.limit) ||
      args.limit < 1 ||
      args.limit > 50)
  )
    return socialError(
      "INVALID_INPUT",
      "Limit must be an integer from 1 to 50 for search or comments.",
    );
  const request = {
    tool: name,
    platform,
    query,
    ...(typeof args.limit === "number" ? { limit: args.limit } : {}),
  };
  if (!endpointFor(request))
    return socialError(
      "UNSUPPORTED",
      "This platform does not support the selected operation.",
    );
  if (name !== "social_search") {
    if (/^https?:\/\//i.test(query)) {
      let url: URL;
      try {
        url = new URL(query);
      } catch {
        return socialError(
          "INVALID_INPUT",
          "Enter a valid platform URL or ID.",
        );
      }
      if (
        url.protocol !== "https:" ||
        url.username ||
        url.password ||
        url.port ||
        !SOCIAL_HOSTS[platform].some(
          (host) => url.hostname === host || url.hostname.endsWith("." + host),
        )
      )
        return socialError(
          "INVALID_INPUT",
          "Use an HTTPS link on the selected social platform.",
        );
    } else if (!/^[A-Za-z0-9_.@-]+$/.test(query)) {
      return socialError(
        "INVALID_INPUT",
        "Enter a platform ID, handle or HTTPS link.",
      );
    }
  }
  return request;
}
export function nextUtcMidnight(now = new Date()): Date {
  const reset = new Date(now);
  reset.setUTCHours(24, 0, 0, 0);
  return reset;
}
export function rateLimitError(
  limit: SocialRateLimitError["error"]["limit"],
  cachedResultsAvailable: boolean,
  now = new Date(),
  reset: Date | null = limit === "200/day" ? nextUtcMidnight(now) : null,
): SocialRateLimitError {
  const retryAfterSeconds = reset
    ? Math.max(0, Math.ceil((reset.getTime() - now.getTime()) / 1000))
    : null;
  return {
    ok: false,
    error: {
      code: "RATE_LIMITED",
      message:
        limit === "unknown"
          ? "The provider rate-limited this request."
          : "The local " + limit + " allowance was reached.",
      limit,
      resetAt: reset?.toISOString() ?? null,
      retryAfterSeconds,
      cachedResultsAvailable,
      guidance: reset
        ? "Wait until the indicated retry time. The provider may enforce additional workspace limits."
        : "The provider did not supply a retry time. Check your workspace limits before trying again.",
    },
  };
}
function retryTime(header: string | null, now: Date): Date | null {
  if (!header) return null;
  const value = /^\d+$/.test(header.trim())
    ? now.getTime() + Number(header) * 1000
    : Date.parse(header);
  if (
    !Number.isFinite(value) ||
    value < now.getTime() ||
    value > now.getTime() + 7 * 86400_000
  )
    return null;
  return new Date(value);
}

/** Only use fields actually declared by authenticated inspect, with known semantic aliases.
 * Refuse incompatible/ambiguous schemas instead of guessing or silently losing a requested limit.
 */
const LOCATIONS = ["body", "queryParams", "pathParams"] as const;
type Location = (typeof LOCATIONS)[number];
type CompositeInput = Partial<
  Record<Location, Record<string, string | number>>
>;
function aliases(request: SocialRequest): string[] {
  if (request.tool === "social_search")
    return ["query", "keyword", "q", "searchQuery", "search_query"];
  const url = /^https:\/\//i.test(request.query);
  if (url)
    return request.tool === "creator_profile"
      ? ["url", "profileUrl", "profile_url", "channelUrl", "channel_url"]
      : ["url", "postUrl", "post_url", "videoUrl", "video_url"];
  if (request.tool === "creator_profile")
    return request.platform === "youtube"
      ? ["channelId", "channel_id", "handle", "username", "id", "channel"]
      : ["handle", "username", "user", "userId", "user_id", "id"];
  return request.platform === "reddit"
    ? ["postId", "post_id", "id", "post"]
    : ["videoId", "video_id", "id", "video"];
}
function allowedSchemaValue(
  schema: Record<string, unknown>,
  value: string | number,
): boolean {
  const type = typeof value;
  if (!(
    schema.type === type ||
    (type === "number" &&
      schema.type === "integer" &&
      Number.isSafeInteger(value))
  ))
    return false;
  if (Array.isArray(schema.enum) && !schema.enum.includes(value)) return false;
  if (has(schema, "const") && schema.const !== value) return false;
  if (type === "string") {
    const length = (value as string).length;
    return (
      !(typeof schema.minLength === "number" && length < schema.minLength) &&
      !(typeof schema.maxLength === "number" && length > schema.maxLength)
    );
  }
  return (
    !(
      typeof schema.minimum === "number" && (value as number) < schema.minimum
    ) &&
    !(typeof schema.maximum === "number" && (value as number) > schema.maximum)
  );
}
export function buildCompositeInput(
  request: SocialRequest,
  input: unknown,
): CompositeInput | undefined {
  if (
    !isObject(input) ||
    (input.bodyType !== undefined && input.bodyType !== "json")
  )
    return undefined;
  const fields: {
    location: Location;
    name: string;
    schema: Record<string, unknown>;
    required: boolean;
  }[] = [];
  for (const location of LOCATIONS) {
    const group = input[location];
    if (group === undefined) continue;
    if (!isObject(group) || (group.type !== undefined && group.type !== "object"))
      return undefined;
    // Inspect can emit empty schemas for unused body/query/path locations.
    // Only skip genuinely empty object schemas, not unknown constraints.
    if (group.properties === undefined) {
      const empty = Object.keys(group).every(key =>
        ["type", "title", "description", "additionalProperties", "required"].includes(key)) &&
        (group.required === undefined || Array.isArray(group.required) && group.required.length === 0);
      if (empty) continue;
      return undefined;
    }
    if (
      !isObject(group.properties) ||
      (group.required !== undefined &&
        (!Array.isArray(group.required) ||
          group.required.some(
            (key) =>
              typeof key !== "string" || !has(group.properties as object, key),
          )))
    )
      return undefined;
    for (const [name, schema] of Object.entries(group.properties)) {
      if (!isObject(schema)) return undefined;
      fields.push({
        location,
        name,
        schema,
        required:
          Array.isArray(group.required) && group.required.includes(name),
      });
    }
  }
  const result: CompositeInput = {};
  const selected = new Set<(typeof fields)[number]>();
  const put = (field: (typeof fields)[number], value: string | number) => {
    if (!allowedSchemaValue(field.schema, value)) return false;
    selected.add(field);
    (result[field.location] ??= {})[field.name] = value;
    return true;
  };
  // If several aliases are present, only prefer a unique required field.
  const choose = (candidates: typeof fields) =>
    candidates.length === 1
      ? candidates[0]
      : candidates.filter((f) => f.required).length === 1
        ? candidates.find((f) => f.required)
        : undefined;
  const queryFields = fields.filter((field) =>
    aliases(request).includes(field.name),
  );
  const target = choose(queryFields);
  if (!target || !put(target, request.query)) return undefined;
  const counts = fields.filter((f) =>
    [
      "limit",
      "count",
      "maxResults",
      "max_results",
      "maxItems",
      "max_items",
    ].includes(f.name),
  );
  if (request.limit !== undefined) {
    const limit = choose(counts);
    if (!limit || !put(limit, request.limit)) return undefined;
  } else if (counts.some((f) => f.required)) {
    const limit = choose(counts);
    const value = limit?.schema.default;
    if (
      !limit ||
      typeof value !== "number" ||
      !Number.isSafeInteger(value) ||
      value < 1 ||
      value > 50 ||
      !put(limit, value)
    )
      return undefined;
  }
  return fields.some((f) => f.required && !selected.has(f))
    ? undefined
    : result;
}
function isZeroPrice(price: unknown): boolean {
  return (
    isObject(price) &&
    price.type === "PER_CALL" &&
    isObject(price.amount) &&
    price.amount.value === 0 &&
    price.amount.currency === "USD" &&
    (price.flatFee === undefined ||
      (isObject(price.flatFee) &&
        price.flatFee.value === 0 &&
        price.flatFee.currency === "USD")) &&
    !has(price, "variants") &&
    !has(price, "selectors") &&
    !has(price, "default") &&
    !has(price, "per") &&
    !has(price, "period")
  );
}
async function boundedJson(response: Response): Promise<unknown> {
  if (!response.body) throw new Error("Missing JSON");
  const length = Number(response.headers.get("content-length"));
  if (length > MAX_RESPONSE_BYTES) {
    await response.body.cancel();
    throw new Error("Oversized response");
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let total = 0,
    text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_RESPONSE_BYTES) throw new Error("Oversized response");
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    const parsed: unknown = JSON.parse(text);
    boundJson(parsed);
    return parsed;
  } finally {
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
type FetchFn = typeof fetch;
export class MonidFreeSocialProvider implements SocialProvider {
  readonly name = "monid-free-social";
  private readonly fetchFn: FetchFn;
  private readonly now: () => number;
  constructor(fetchFn?: FetchFn, now = Date.now) {
    this.fetchFn = fetchFn ?? ((input, init) => fetch(input, init));
    this.now = now;
  }
  async run(request: SocialRequest, apiKey: string): Promise<SocialResponse> {
    const { tool, ...args } = request;
    const valid = validateSocialRequest(tool, args);
    if ("ok" in valid) return valid;
    const endpoint = endpointFor(valid)!;
    if (!apiKey.trim())
      return socialError(
        "NO_API_KEY",
        "No Monid API key configured.",
        "Set MONID_API_KEY in the local process environment.",
      );
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
    const call = (path: "/v1/inspect" | "/v1/run", body: unknown) =>
      this.fetchFn("https://api.monid.ai" + path, {
        method: "POST",
        headers: {
          Authorization: "Bearer " + apiKey.trim(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        signal: controller.signal,
        redirect: "error",
        cache: "no-store",
      });
    const httpError = (response: Response): SocialResponse | undefined => {
      if (response.status === 429) {
        const now = new Date(this.now());
        return rateLimitError(
          "unknown",
          false,
          now,
          retryTime(response.headers.get("retry-after"), now),
        );
      }
      if (response.status === 401 || response.status === 403)
        return socialError(
          "BAD_API_KEY",
          "Monid denied access.",
          "Check the key, workspace and required scopes.",
        );
      if (!response.ok)
        return socialError(
          "PROVIDER_ERROR",
          "Monid returned HTTP " + response.status + ".",
          "Check provider status or endpoint availability before retrying.",
        );
      return undefined;
    };
    try {
      const inspection = await call("/v1/inspect", {
        provider: "sft",
        endpoint,
      });
      const inspectionError = httpError(inspection);
      if (inspectionError) {
        void inspection.body?.cancel().catch(() => {});
        return inspectionError;
      }
      const meta = await boundedJson(inspection);
      if (
        !isObject(meta) ||
        meta.provider !== "sft" ||
        meta.endpoint !== endpoint ||
        !isZeroPrice(meta.price) ||
        !Array.isArray(meta.tags) ||
        !meta.tags.includes("free") ||
        meta.byok !== undefined ||
        meta.deprecation !== undefined
      )
        return socialError(
          "FREE_ONLY",
          "Cannot verify a fixed $0 free endpoint. No run was submitted.",
        );
      const input = buildCompositeInput(valid, meta.input);
      if (!input)
        return socialError(
          "UNSUPPORTED",
          "The inspected endpoint schema does not match this tool's inputs. No run was submitted.",
        );
      const response = await call("/v1/run", {
        provider: "sft",
        endpoint,
        maxCost: 0,
        input,
      });
      const error = httpError(response);
      if (error) {
        void response.body?.cancel().catch(() => {});
        return error;
      }
      const run = await boundedJson(response);
      if (!isObject(run))
        return socialError("PROVIDER_ERROR", "Invalid provider response.");
      if (run.status === "BLOCKED")
        return socialError(
          "BLOCKED",
          "Monid blocked this run under a workspace control.",
          "Check your workspace's budget or run caps. No result was cached.",
        );
      if (
        response.status === 202 ||
        ["READY", "RUNNING", "STOPPING"].includes(String(run.status))
      )
        return socialError(
          "PENDING",
          "The provider accepted an asynchronous run, but it has not completed.",
          "Inspect the run in your Monid dashboard before submitting another.",
        );
      if (
        run.status !== "COMPLETED" ||
        run.provider !== "sft" ||
        run.endpoint !== endpoint ||
        !isObject(run.providerResponse) ||
        typeof run.providerResponse.httpStatus !== "number" ||
        run.providerResponse.httpStatus < 200 ||
        run.providerResponse.httpStatus >= 300 ||
        (run.providerResponse.error !== undefined &&
          run.providerResponse.error !== null) ||
        (run.outcome !== undefined && run.outcome !== "SUCCEEDED") ||
        !has(run, "output")
      )
        return socialError(
          "PROVIDER_ERROR",
          "Monid did not return a successful completed run.",
        );
      if (
        run.cost !== undefined &&
        (!isObject(run.cost) ||
          run.cost.value !== 0 ||
          run.cost.currency !== "USD")
      )
        return socialError(
          "FREE_ONLY",
          "The provider reported an unexpected charge or price. Check your workspace before running again.",
        );
      if (sizeInBytes(JSON.stringify(run.output)) > MAX_SOCIAL_RESULT_BYTES)
        return socialError(
          "LIMIT",
          "Social output exceeds the safe result size.",
        );
      return {
        ok: true,
        tool: valid.tool,
        platform: valid.platform,
        endpoint,
        cached: false,
        data: run.output,
      };
    } catch {
      return socialError(
        controller.signal.aborted ? "NETWORK" : "PROVIDER_ERROR",
        controller.signal.aborted
          ? "Social provider request timed out."
          : "Could not read a valid bounded provider response.",
        "Check your workspace run history before retrying; a submitted request may have consumed allowance.",
      );
    } finally {
      clearTimeout(timeout);
    }
  }
}
interface CacheEntry {
  at: number;
  result: SocialResult;
}
interface Scope {
  key: string;
  cache: Map<string, CacheEntry>;
  calls: number[];
  cooldown: SocialRateLimitError | null;
}
export class SocialClient {
  private scope: Scope = {
    key: "",
    cache: new Map(),
    calls: [],
    cooldown: null,
  };
  private queue: Promise<unknown> = Promise.resolve();
  private queued = 0;
  private readonly provider: SocialProvider;
  private readonly ttlMs: number;
  private readonly now: () => number;
  constructor(
    provider: SocialProvider,
    ttlMs = 10 * 60 * 1000,
    now = Date.now,
  ) {
    this.provider = provider;
    this.ttlMs = ttlMs;
    this.now = now;
  }
  private prune(scope = this.scope) {
    const now = this.now(),
      cut = Math.min(new Date(now).setUTCHours(0, 0, 0, 0), now - 3600_000);
    scope.calls = scope.calls.filter((t) => t > cut || t === cut);
    for (const [key, entry] of scope.cache)
      if (now - entry.at >= this.ttlMs) scope.cache.delete(key);
  }
  usage(): {
    lastHour: number;
    todayUtc: number;
    perHour: number;
    perDay: number;
  } {
    this.prune();
    const now = this.now(),
      midnight = new Date(now).setUTCHours(0, 0, 0, 0);
    return {
      lastHour: this.scope.calls.filter((t) => now - t < 3600_000).length,
      todayUtc: this.scope.calls.filter((t) => t >= midnight).length,
      perHour: FREE_LIMITS.perHour,
      perDay: FREE_LIMITS.perDay,
    };
  }
  run(request: SocialRequest, apiKey: string): Promise<SocialResponse> {
    const { tool, ...args } = request;
    const valid = validateSocialRequest(tool, args);
    if ("ok" in valid) return Promise.resolve(valid);
    const credential = apiKey.trim();
    if (credential !== this.scope.key)
      this.scope = {
        key: credential,
        cache: new Map(),
        calls: [],
        cooldown: null,
      };
    if (!credential)
      return Promise.resolve(
        socialError("NO_API_KEY", "No Monid API key configured."),
      );
    const scope = this.scope;
    const key = JSON.stringify([
      valid.tool,
      valid.platform,
      valid.query,
      valid.limit ?? null,
    ]);
    this.prune(scope);
    const hit = scope.cache.get(key);
    if (hit) return Promise.resolve({ ...hit.result, cached: true });
    if (this.queued >= MAX_QUEUE)
      return Promise.resolve(
        socialError("BUSY", "Social request queue is full. Retry later."),
      );
    this.queued++;
    const queuedAt = this.now();
    const task = this.queue
      .then(async (): Promise<SocialResponse> => {
        if (scope !== this.scope)
          return socialError(
            "BAD_API_KEY",
            "Credential changed; submit the request again.",
          );
        this.prune(scope);
        const cached = scope.cache.get(key);
        if (cached) return { ...cached.result, cached: true };
        if (this.now() - queuedAt > MAX_QUEUE_WAIT_MS)
          return socialError("BUSY", "Social request waited too long in the queue; no provider call was submitted.", "Try again when the current request completes.");
        const now = new Date(this.now());
        if (
          scope.cooldown?.error.resetAt &&
          Date.parse(scope.cooldown.error.resetAt) > now.getTime()
        )
          return rateLimitError(
            scope.cooldown.error.limit,
            false,
            now,
            new Date(scope.cooldown.error.resetAt),
          );
        const usage = this.usage();
        if (usage.todayUtc >= FREE_LIMITS.perDay)
          return rateLimitError("200/day", false, now);
        if (usage.lastHour >= FREE_LIMITS.perHour) {
          const oldest = scope.calls.filter(
            (t) => now.getTime() - t < 3600_000,
          )[0];
          return rateLimitError(
            "50/hour",
            false,
            now,
            new Date(oldest + 3600_000),
          );
        }
        // Count attempts conservatively; a failed transport can still have reached the provider.
        scope.calls.push(this.now());
        let result: SocialResponse;
        try {
          result = await this.provider.run(valid, credential);
        } catch {
          return socialError("PROVIDER_ERROR", "Social provider failed.");
        }
        if (scope !== this.scope)
          return socialError(
            "BAD_API_KEY",
            "Credential changed during the request; result discarded.",
          );
        if (result.ok) {
          if (sizeInBytes(JSON.stringify(result)) > MAX_SOCIAL_RESULT_BYTES)
            return socialError(
              "LIMIT",
              "Social output exceeds the safe result size.",
            );
          while (scope.cache.size >= MAX_CACHE_ENTRIES)
            scope.cache.delete(scope.cache.keys().next().value!);
          scope.cache.set(key, { at: this.now(), result });
        } else if (result.ok === false && result.error.code === "RATE_LIMITED")
          scope.cooldown = { ok: false, error: result.error };
        return result;
      })
      .finally(() => {
        this.queued--;
      });
    this.queue = task.catch(() => undefined);
    return task;
  }
}
