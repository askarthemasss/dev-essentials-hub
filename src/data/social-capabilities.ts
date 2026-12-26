import type { AgentCapability } from "./agent-capabilities.ts";

/** Opt-in Monid tools; no provider access without a configured local credential. */
export const socialToolDefinitions: readonly AgentCapability[] = [
  {
    name: "social_search",
    category: "Social data", network: true,
    example: { platform: "youtube", query: "angular signals" },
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
    category: "Social data", network: true,
    example: { platform: "reddit", query: "abc123" },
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
    category: "Social data", network: true,
    example: { platform: "youtube", query: "video-id" },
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
    category: "Social data", network: true,
    example: { platform: "tiktok", query: "@creator" },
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
];

