import {
  MonidFreeSocialProvider,
  SocialClient,
  type SocialPlatform,
  type SocialResponse,
  type SocialToolName,
} from "../src/lib/social.ts";

/**
 * Social MCP tools. Unlike the deterministic local operations, these call
 * Monid's Free Social API over the network with the user's own free key
 * from MONID_API_KEY. Without the key they return a setup error.
 * Rate limits surface as structured RATE_LIMITED errors with reset time.
 */
export const socialToolDefinitions = [
  {
    name: "social_search",
    title: "Social search",
    description: "Search Reddit, TikTok or YouTube posts/videos by keyword via Monid Free Social API (50/hr, 200/day free). Requires MONID_API_KEY.",
    inputSchema: {
      type: "object",
      properties: {
        platform: { type: "string", enum: ["reddit", "tiktok", "youtube"] },
        query: { type: "string", minLength: 1, maxLength: 300 },
        limit: { type: "integer", minimum: 1, maximum: 50 },
      },
      required: ["platform", "query"],
      additionalProperties: false,
    },
  },
  {
    name: "social_comments",
    title: "Social comments",
    description: "Fetch comments for a Reddit post, TikTok video or YouTube video. Requires MONID_API_KEY.",
    inputSchema: {
      type: "object",
      properties: {
        platform: { type: "string", enum: ["reddit", "tiktok", "youtube"] },
        query: { type: "string", minLength: 1, maxLength: 500 },
        limit: { type: "integer", minimum: 1, maximum: 50 },
      },
      required: ["platform", "query"],
      additionalProperties: false,
    },
  },
  {
    name: "social_transcript",
    title: "Social transcript",
    description: "Get the spoken-word transcript of a TikTok or YouTube video. Requires MONID_API_KEY.",
    inputSchema: {
      type: "object",
      properties: {
        platform: { type: "string", enum: ["tiktok", "youtube"] },
        query: { type: "string", minLength: 1, maxLength: 500 },
      },
      required: ["platform", "query"],
      additionalProperties: false,
    },
  },
  {
    name: "creator_profile",
    title: "Creator profile",
    description: "Profile and audience stats for a Reddit user, TikTok creator or YouTube channel. Requires MONID_API_KEY.",
    inputSchema: {
      type: "object",
      properties: {
        platform: { type: "string", enum: ["reddit", "tiktok", "youtube"] },
        query: { type: "string", minLength: 1, maxLength: 300 },
      },
      required: ["platform", "query"],
      additionalProperties: false,
    },
  },
] as const;

export const socialToolNames = new Set<string>(socialToolDefinitions.map((tool) => tool.name));

const client = new SocialClient(new MonidFreeSocialProvider());

export async function callSocialTool(
  name: string,
  args: Record<string, unknown>,
  apiKey: string | undefined = process.env.MONID_API_KEY,
  socialClient: SocialClient = client,
): Promise<SocialResponse> {
  const platform = args.platform as SocialPlatform;
  const query = typeof args.query === "string" ? args.query.trim() : "";
  if (!["reddit", "tiktok", "youtube"].includes(platform) || !query) {
    return {
      ok: false,
      error: {
        code: "UNSUPPORTED",
        message: "platform (reddit|tiktok|youtube) and a non-empty query are required.",
      },
    };
  }
  return socialClient.run(
    {
      tool: name as SocialToolName,
      platform,
      query,
      ...(typeof args.limit === "number" ? { limit: args.limit } : {}),
    },
    apiKey ?? "",
  );
}
