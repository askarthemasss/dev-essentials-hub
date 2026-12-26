/** Full catalogue for the /social page. Verified against Monid's Free Social API page, Dec 2026. */
export interface SocialEndpoint {
  platform: "Reddit" | "TikTok" | "YouTube" | "Instagram" | "LinkedIn";
  endpoint: string;
  capability: string;
  free: boolean;
}

export const socialEndpoints: SocialEndpoint[] = [
  { platform: "Reddit", endpoint: "/free/reddit/search", capability: "Search posts by keyword across subreddits, up to 10 per call", free: true },
  { platform: "Reddit", endpoint: "/free/reddit/subreddit-posts", capability: "Latest/top posts from one subreddit, up to 25 per call", free: true },
  { platform: "Reddit", endpoint: "/free/reddit/post", capability: "One post with full text", free: true },
  { platform: "Reddit", endpoint: "/free/reddit/comments", capability: "Comments on a post, up to 50 per call", free: true },
  { platform: "Reddit", endpoint: "/free/reddit/user", capability: "User profile: karma, account age, bio", free: true },
  { platform: "TikTok", endpoint: "/free/tiktok/search", capability: "Search videos by keyword, up to 20 per call", free: true },
  { platform: "TikTok", endpoint: "/free/tiktok/profile", capability: "Creator profile and follower stats", free: true },
  { platform: "TikTok", endpoint: "/free/tiktok/videos", capability: "Videos from one creator account", free: true },
  { platform: "TikTok", endpoint: "/free/tiktok/video", capability: "One video with stats and metadata", free: true },
  { platform: "TikTok", endpoint: "/free/tiktok/comments", capability: "Comments on a video", free: true },
  { platform: "TikTok", endpoint: "/free/tiktok/transcript", capability: "Spoken-word transcript of a video", free: true },
  { platform: "YouTube", endpoint: "/free/youtube/search", capability: "Search videos with views, likes and upload date, up to 10 per call", free: true },
  { platform: "YouTube", endpoint: "/free/youtube/video", capability: "One video with stats and metadata", free: true },
  { platform: "YouTube", endpoint: "/free/youtube/transcript", capability: "Caption transcript of a video", free: true },
  { platform: "YouTube", endpoint: "/free/youtube/comments", capability: "Comments on a video", free: true },
  { platform: "YouTube", endpoint: "/free/youtube/channel", capability: "Channel profile and subscriber stats", free: true },
  { platform: "YouTube", endpoint: "/free/youtube/channel-videos", capability: "Latest videos from one channel", free: true },
  { platform: "Instagram", endpoint: "/free/instagram/*", capability: "In the Monid catalog; not wired into the four tools yet", free: true },
  { platform: "LinkedIn", endpoint: "/free/linkedin/*", capability: "In the Monid catalog; not wired into the four tools yet", free: true },
];

export interface SocialToolDoc {
  name: string;
  title: string;
  description: string;
  inputs: string;
  output: string;
  example: string;
}

export const socialToolDocs: SocialToolDoc[] = [
  {
    name: "social_search",
    title: "Search posts and videos",
    description: "Keyword search across Reddit, TikTok or YouTube in one call.",
    inputs: "platform (reddit | tiktok | youtube), query (keyword), limit (optional)",
    output: "JSON list of matching posts/videos with title, author, stats and URL, as returned by the provider.",
    example: '{ "platform": "youtube", "query": "angular signals", "limit": 10 }',
  },
  {
    name: "social_comments",
    title: "Read comments",
    description: "Fetch comments for one post or video to gauge sentiment and questions.",
    inputs: "platform, query (post/video id or URL), limit (optional)",
    output: "JSON list of comments with author, text and score/likes.",
    example: '{ "platform": "reddit", "query": "<post-id>", "limit": 50 }',
  },
  {
    name: "social_transcript",
    title: "Get a transcript",
    description: "Spoken-word transcript for TikTok and YouTube videos, ready to summarise.",
    inputs: "platform (tiktok | youtube), query (video id or URL)",
    output: "JSON transcript segments with timestamps where the provider supplies them.",
    example: '{ "platform": "youtube", "query": "<video-id>" }',
  },
  {
    name: "creator_profile",
    title: "Creator profile",
    description: "Profile and audience stats for a Reddit user, TikTok creator or YouTube channel.",
    inputs: "platform, query (handle, username or channel id)",
    output: "JSON profile: name, bio, followers/subscribers or karma, and counts.",
    example: '{ "platform": "tiktok", "query": "@creator" }',
  },
];
