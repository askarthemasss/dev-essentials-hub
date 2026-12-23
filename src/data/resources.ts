/**
 * Curated external developer resources. Every entry is a best-in-class tool
 * for its job with an official link; this is a directory, not a count.
 * Links open in a new tab and nothing here runs inside DevToolbox.
 */
export interface Resource {
  name: string;
  description: string;
  url: string;
  category: string;
  /** Short brand mark shown in Wrapped cards, e.g. "▲" or "LC". */
  logo?: string;
  /** Brand colour for the logo chip (hex). */
  logoColor?: string;
  /** Mail search phrase the card offers click-to-copy for, e.g. a Wrapped email subject. */
  copyPhrase?: string;
}

export const resourceCategories = [
  "GitHub",
  "IDE & Playgrounds",
  "AI Development Platforms",
  "Personal AI Agents",
  "Free AI APIs",
  "Diagrams & Whiteboard",
  "Design & Frontend",
  "API & Backend",
  "Database",
  "Performance",
  "Security",
  "Packages & Dependencies",
  "DevOps & Labs",
  "Deployment",
  "Data & Text",
  "Docs & Reference",
  "2026 Dev Wrapped (seasonal)",
] as const;

export const wrappedCategory = "2026 Dev Wrapped (seasonal)";

export const resources: Resource[] = [
  // GitHub — use the repo link generator above for per-repository links.
  { name: "GitDiagram", description: "Turn any public repo into an interactive architecture diagram.", url: "https://gitdiagram.com/", category: "GitHub" },
  { name: "DeepWiki", description: "AI-generated wiki with diagrams and Q&A for a repository.", url: "https://deepwiki.com/", category: "GitHub" },
  { name: "Google Code Wiki", description: "Gemini-written repo wiki, regenerated as pull requests merge.", url: "https://codewiki.google/", category: "GitHub" },
  { name: "github.dev", description: "Official VS Code in the browser for a repo; press . on GitHub.", url: "https://github.dev/", category: "GitHub" },
  { name: "GitHub1s", description: "Read-only VS Code view of a repo, no sign-in needed.", url: "https://github1s.com/", category: "GitHub" },
  { name: "Sourcegraph", description: "Cross-repo code search with go-to-definition and references.", url: "https://sourcegraph.com/search", category: "GitHub" },
  { name: "GitIngest", description: "Flatten a repo into one prompt-sized text file for an LLM.", url: "https://gitingest.com/", category: "GitHub" },
  { name: "Repomix", description: "Pack a repo into a single AI-friendly file with token counts.", url: "https://repomix.com/", category: "GitHub" },
  { name: "GitMCP", description: "Expose a repo as an MCP server your AI agent can query.", url: "https://gitmcp.io/", category: "GitHub" },
  { name: "DownGit", description: "Download a single folder or file from a repo as a ZIP.", url: "https://minhaskamal.github.io/DownGit/", category: "GitHub" },
  { name: "Star History", description: "Chart a repository's GitHub stars over time.", url: "https://www.star-history.com/", category: "GitHub" },

  // IDE & Playgrounds
  { name: "VS Code Web", description: "VS Code in a browser tab, no install.", url: "https://vscode.dev/", category: "IDE & Playgrounds" },
  { name: "StackBlitz", description: "Full framework projects with real Node.js running in the browser.", url: "https://stackblitz.com/", category: "IDE & Playgrounds" },
  { name: "CodeSandbox", description: "Shareable cloud sandboxes and templates for web projects.", url: "https://codesandbox.io/", category: "IDE & Playgrounds" },
  { name: "CodePen", description: "Front-end demos with HTML, CSS and JS panels and live preview.", url: "https://codepen.io/", category: "IDE & Playgrounds" },
  { name: "JSFiddle", description: "Fastest shareable link for a small front-end reproduction.", url: "https://jsfiddle.net/", category: "IDE & Playgrounds" },
  { name: "OneCompiler", description: "Run snippets across 100+ languages in one editor.", url: "https://onecompiler.com/", category: "IDE & Playgrounds" },
  { name: "GitHub Codespaces", description: "Full cloud dev environment for a repository.", url: "https://codespaces.new/", category: "IDE & Playgrounds" },

  // AI Development Platforms
  { name: "Google AI Studio", description: "Prompt, prototype and build apps with Gemini; get your Gemini API key here.", url: "https://aistudio.google.com/", category: "AI Development Platforms" },
  { name: "Grok Build", description: "AI IDE and cloud coding agents, formerly Cursor.", url: "https://grok.com/build", category: "AI Development Platforms" },
  { name: "Google Antigravity", description: "Google's agent-first IDE and development platform.", url: "https://antigravity.google/", category: "AI Development Platforms" },
  { name: "Claude Code", description: "Anthropic's agentic coding tool for terminal, IDE and web.", url: "https://claude.com/product/claude-code", category: "AI Development Platforms" },
  { name: "Muse", description: "OpenAI's coding agent for writing, reviewing and shipping code.", url: "https://openai.com/codex/", category: "AI Development Platforms" },
  { name: "v0", description: "Prompt to polished React and Next.js interfaces, deployable to Vercel.", url: "https://v0.app/", category: "AI Development Platforms" },
  { name: "Bolt.new", description: "Code-first AI builder that writes, runs and deploys in the browser.", url: "https://bolt.new/", category: "AI Development Platforms" },
  { name: "Lovable", description: "Describe a full-stack app; database, auth and publishing handled.", url: "https://lovable.dev/", category: "AI Development Platforms" },

  // Personal AI Agents
  { name: "ChatGPT Dots", description: "Hosted always-on agent inside ChatGPT; included with paid ChatGPT plans.", url: "https://chatgpt.com/dots", category: "Personal AI Agents" },
  { name: "Grok Bot", description: "Hosted team of always-on agents sharing a cloud computer; paid plans.", url: "https://grok.com/product/bot", category: "Personal AI Agents" },
  { name: "Claude Duet", description: "Hosted proactive agent for email, calendar and work; paid Claude plans.", url: "https://claude.com/changelog/claude-duet-out-of-research-preview", category: "Personal AI Agents" },
  { name: "Meta Muse", description: "Hosted personal AI agent in its app and WhatsApp; free tier available.", url: "https://muse.ai/", category: "Personal AI Agents" },
  { name: "Gemini Task", description: "Hosted always-on agent in the Gemini app, formerly Spark; region and plan limits apply.", url: "https://gemini.google.com/", category: "Personal AI Agents" },
  { name: "OpenClaw", description: "Open-source personal AI agent you run and self-host yourself.", url: "https://openclaw.ai/", category: "Personal AI Agents" },
  { name: "Hermes Agent", description: "Open-source agent framework you self-host with your own model keys.", url: "https://hermesagent.com/", category: "Personal AI Agents" },

  // Free AI APIs — limits change often; check each console before building on them.
  { name: "Groq", description: "Free API key, no card, for very fast open-model inference; check current limits.", url: "https://console.groq.com/", category: "Free AI APIs" },
  { name: "Gemini API (AI Studio)", description: "Free tier for Gemini models via AI Studio, no card; check per-model limits.", url: "https://aistudio.google.com/", category: "Free AI APIs" },
  { name: "OpenRouter", description: "One key for many models; models tagged :free cost nothing, with daily caps.", url: "https://openrouter.ai/", category: "Free AI APIs" },
  { name: "Cloudflare Workers AI", description: "Free daily Neuron allowance for open models called from a Worker.", url: "https://developers.cloudflare.com/workers-ai/", category: "Free AI APIs" },
  { name: "SambaNova Cloud", description: "Free tier on big open models, small daily cap; check current limits.", url: "https://cloud.sambanova.ai/", category: "Free AI APIs" },
  { name: "Mistral AI", description: "Free Experiment plan for Mistral models; phone verification may apply.", url: "https://console.mistral.ai/", category: "Free AI APIs" },
  { name: "Cohere", description: "Free trial API key with a monthly call allowance; check current limits.", url: "https://dashboard.cohere.com/", category: "Free AI APIs" },
  { name: "Cerebras", description: "Fast inference trial; card may be required, not a permanent free tier.", url: "https://cloud.cerebras.ai/", category: "Free AI APIs" },

  // Diagrams & Whiteboard
  { name: "Excalidraw", description: "Hand-drawn architecture sketches and whiteboards.", url: "https://excalidraw.com/", category: "Diagrams & Whiteboard" },
  { name: "tldraw", description: "Instant shared infinite canvas for quick diagrams.", url: "https://tldraw.com/", category: "Diagrams & Whiteboard" },
  { name: "diagrams.net", description: "Formal flowcharts and ER diagrams, files storable in Git.", url: "https://app.diagrams.net/", category: "Diagrams & Whiteboard" },
  { name: "Mermaid Live", description: "Write diagrams as text and render them live.", url: "https://mermaid.live/", category: "Diagrams & Whiteboard" },
  { name: "dbdiagram.io", description: "Schema-as-code ER diagrams with SQL import and export.", url: "https://dbdiagram.io/", category: "Diagrams & Whiteboard" },

  // Design & Frontend
  { name: "Figma", description: "The standard collaborative interface design and handoff tool.", url: "https://www.figma.com/", category: "Design & Frontend" },
  { name: "Penpot", description: "Open-source design platform built on SVG, CSS and HTML.", url: "https://penpot.app/", category: "Design & Frontend" },
  { name: "Tailwind Play", description: "Official Tailwind CSS playground with live preview and sharing.", url: "https://play.tailwindcss.com/", category: "Design & Frontend" },
  { name: "Can I Use", description: "Browser support tables with usage percentages before you ship.", url: "https://caniuse.com/", category: "Design & Frontend" },
  { name: "Squoosh", description: "Compress and convert images locally in the browser.", url: "https://squoosh.app/", category: "Design & Frontend" },
  { name: "SVGOMG", description: "Visual SVG optimiser powered by SVGO.", url: "https://jakearchibald.github.io/svgomg/", category: "Design & Frontend" },
  { name: "Carbon", description: "Turn code snippets into shareable, styled images.", url: "https://carbon.now.sh/", category: "Design & Frontend" },
  { name: "ray.so", description: "Clean code screenshots with themes and PNG/SVG export.", url: "https://ray.so/", category: "Design & Frontend" },

  // API & Backend
  { name: "Hoppscotch", description: "Open-source browser API client for REST, GraphQL and WebSocket.", url: "https://hoppscotch.io/", category: "API & Backend" },
  { name: "Swagger Editor", description: "Design OpenAPI specs with validation as you write.", url: "https://editor.swagger.io/", category: "API & Backend" },
  { name: "Beeceptor", description: "Rule-based mock APIs without standing up a server.", url: "https://beeceptor.com/", category: "API & Backend" },
  { name: "Webhook.site", description: "Throwaway URL to inspect incoming webhooks; never send real data.", url: "https://webhook.site/", category: "API & Backend" },
  { name: "httpbin", description: "Echoes your requests back to debug an HTTP client.", url: "https://httpbin.org/", category: "API & Backend" },

  // Database
  { name: "DB Fiddle", description: "Run and share SQL across MySQL, PostgreSQL and SQLite versions.", url: "https://www.db-fiddle.com/", category: "Database" },
  { name: "dbdiagram.io", description: "Design database schemas as code and export SQL.", url: "https://dbdiagram.io/", category: "Database" },

  // Performance
  { name: "PageSpeed Insights", description: "Official Core Web Vitals field data plus a Lighthouse lab audit.", url: "https://pagespeed.web.dev/", category: "Performance" },
  { name: "WebPageTest", description: "Deep waterfall, filmstrip and multi-location load analysis.", url: "https://webpagetest.org/", category: "Performance" },
  { name: "GTmetrix", description: "Lighthouse reports with history, monitoring and alerts.", url: "https://gtmetrix.com/", category: "Performance" },
  { name: "Bundlephobia", description: "True bundle-size cost of an npm package before you install it.", url: "https://bundlephobia.com/", category: "Performance" },

  // Security
  { name: "Mozilla Observatory", description: "Security headers and TLS grade with concrete fixes.", url: "https://developer.mozilla.org/en-US/observatory", category: "Security" },
  { name: "SSL Labs", description: "Deep TLS and certificate configuration review.", url: "https://www.ssllabs.com/ssltest/", category: "Security" },
  { name: "CyberChef", description: "GCHQ's chainable encoding, encryption and data-analysis recipes.", url: "https://gchq.github.io/CyberChef/", category: "Security" },

  // Packages & Dependencies
  { name: "npm trends", description: "Compare npm package downloads to pick a library.", url: "https://npmtrends.com/", category: "Packages & Dependencies" },
  { name: "deps.dev", description: "Google's view of security, licences and dependency trees.", url: "https://deps.dev/", category: "Packages & Dependencies" },
  { name: "Bundlephobia", description: "Check a package's size cost and tree-shakeability.", url: "https://bundlephobia.com/", category: "Packages & Dependencies" },

  // DevOps & Labs
  { name: "Killercoda", description: "Browser Linux, Docker and Kubernetes labs, no install.", url: "https://killercoda.com/", category: "DevOps & Labs" },
  { name: "Play with Docker", description: "Free temporary Docker playground in the browser.", url: "https://labs.play-with-docker.com/", category: "DevOps & Labs" },

  // Deployment
  { name: "Vercel", description: "Frontend and full-stack hosting with preview deployments per PR.", url: "https://vercel.com/", category: "Deployment" },
  { name: "Cloudflare Pages", description: "Static and full-stack sites on Cloudflare's edge network.", url: "https://pages.cloudflare.com/", category: "Deployment" },
  { name: "Cloudflare Workers", description: "Serverless functions running at the edge, close to users.", url: "https://workers.cloudflare.com/", category: "Deployment" },
  { name: "GitHub Pages", description: "Free static hosting straight from a GitHub repository.", url: "https://pages.github.com/", category: "Deployment" },
  { name: "Netlify", description: "Static and full-stack hosting with deploy previews and forms.", url: "https://www.netlify.com/", category: "Deployment" },
  { name: "Render", description: "Web services, workers, cron and databases from a Git repo.", url: "https://render.com/", category: "Deployment" },
  { name: "Railway", description: "Deploy full-stack apps and databases with minimal config.", url: "https://railway.com/", category: "Deployment" },
  { name: "Fly.io", description: "Run containers close to users in regions worldwide.", url: "https://fly.io/", category: "Deployment" },
  { name: "Firebase Hosting", description: "Fast static hosting with CDN, previews and custom domains.", url: "https://firebase.google.com/docs/hosting", category: "Deployment" },
  { name: "Supabase", description: "Hosted Postgres backend with auth, storage and realtime.", url: "https://supabase.com/", category: "Deployment" },

  // Data & Text
  { name: "JSON Crack", description: "Visualise JSON, YAML, XML and CSV as interactive graphs.", url: "https://jsoncrack.com/", category: "Data & Text" },
  { name: "regex101", description: "Regex debugger with token-by-token explanation.", url: "https://regex101.com/", category: "Data & Text" },
  { name: "transform.tools", description: "Convert between formats: JSON to TypeScript, CSS to JS and more.", url: "https://transform.tools/", category: "Data & Text" },
  { name: "Diffchecker", description: "Side-by-side text comparison with highlighted changes.", url: "https://www.diffchecker.com/", category: "Data & Text" },
  { name: "explainshell", description: "Every shell flag explained from the man pages.", url: "https://explainshell.com/", category: "Data & Text" },
  { name: "crontab.guru", description: "Cron expression to plain English with next run times.", url: "https://crontab.guru/", category: "Data & Text" },

  // Docs & Reference
  { name: "MDN Web Docs", description: "The web platform reference for HTML, CSS and JavaScript.", url: "https://developer.mozilla.org/", category: "Docs & Reference" },
  { name: "DevDocs", description: "100+ API docs in one fast, searchable, offline-capable UI.", url: "https://devdocs.io/", category: "Docs & Reference" },
  { name: "roadmap.sh", description: "Learning roadmaps by role and skill.", url: "https://roadmap.sh/", category: "Docs & Reference" },

  // 2026 Dev Wrapped (seasonal) — official where marked; unofficial ones labelled.
  { name: "Google AI Studio Wrapped", description: "Official: your 2026 in Google AI Studio, as a shareable story.", url: "https://ai.studio/wrapped", category: "2026 Dev Wrapped (seasonal)", logo: "✦", logoColor: "#4285f4" },
  { name: "Lovable Wrapped", description: "Official: search \u201cYour 2026 Lovable Aura is here\u201d in your mail.", url: "https://lovable.dev/", category: "2026 Dev Wrapped (seasonal)", logo: "♥", logoColor: "#ff5c8a", copyPhrase: "Your 2026 Lovable Aura is here" },
  { name: "Vercel Wrapped", description: "Official: search \u201cYour Vercel Wrapped 2026\u201d in your mail.", url: "https://vercel.com/", category: "2026 Dev Wrapped (seasonal)", logo: "▲", logoColor: "#ffffff", copyPhrase: "Your Vercel Wrapped 2026" },
  { name: "LeetCode Rewind", description: "Official: your 2026 LeetCode year in review.", url: "https://leetcode.com/rewind/2026/?ref=home-banner", category: "2026 Dev Wrapped (seasonal)", logo: "LC", logoColor: "#ffa116" },
  { name: "Git Wrapped", description: "Unofficial: popular GitHub year-in-review from your public activity.", url: "https://git-wrapped.com/", category: "2026 Dev Wrapped (seasonal)", logo: "GH", logoColor: "#a371f7" },
  { name: "DevWrapped.26", description: "Unofficial: build your 2026 dev recap, with manual and LeetCode stats.", url: "https://dev-wrapped-26.vercel.app/", category: "2026 Dev Wrapped (seasonal)", logo: "26", logoColor: "#06d0f9" },
  { name: "Coder Stats Card", description: "Unofficial: coding year-in-review across Codeforces, LeetCode, AtCoder and CodeChef.", url: "https://coderstatscard.vercel.app/coding-year-in-review", category: "2026 Dev Wrapped (seasonal)", logo: "CS", logoColor: "#60a5fa" },
];

export const wrappedResources = resources.filter(
  (resource) => resource.category === wrappedCategory,
);

/**
 * The Resources directory excludes the seasonal Wrapped entries: those live
 * only in the homepage section (and Quick Open search) until 31 Jan 2027.
 */
export const directoryCategories = resourceCategories.filter(
  (category) => category !== wrappedCategory,
);

export const directoryResources = resources.filter(
  (resource) => resource.category !== wrappedCategory,
);
