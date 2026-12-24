/**
 * Curated agent skills from official publishers or proven authors only.
 * Every entry links its exact GitHub URL (skill folder where one exists),
 * never a bare owner/repo, so a lookalike copy cannot pass as the original.
 * Fake skills copying popular names have spread malware, so the directory
 * shows the publisher and an install command pinned to the exact URL.
 */
export interface Skill {
  name: string;
  description: string;
  /** Exact GitHub URL: skill folder where one exists, else the official repo. */
  url: string;
  publisher: string;
  category: string;
  /** Install command pinned to the exact URL above. */
  install: string;
}

export const skillCategories = [
  "Security",
  "Agent workflow",
  "Design & frontend",
  "Testing & browser",
  "Backend, database & payments",
  "Cloud & DevOps",
  "AI & media",
  "Mobile, MCP & docs",
] as const;

const skill = (
  name: string,
  description: string,
  url: string,
  publisher: string,
  category: string,
): Skill => ({ name, description, url, publisher, category, install: `npx skills add ${url}` });

export const skills: Skill[] = [
  skill("Cloudflare security-audit", "Full-repo security audit with independent finding checks, findings.json and SARIF output.", "https://github.com/cloudflare/security-audit-skill", "Cloudflare (official)", "Security"),
  skill("Trail of Bits Skills", "Security research skills from the audit firm: static analysis, differential review and variant analysis.", "https://github.com/trailofbits/skills", "Trail of Bits (official)", "Security"),
  skill("NVIDIA SkillSpector", "Review AI agent skills before installation for malicious or over-permissioned behaviour.", "https://github.com/NVIDIA/SkillSpector/blob/main/skills/skill-inspector/SKILL.md", "NVIDIA (official)", "Security"),
  skill("Semgrep", "Fast pattern-based security scanning; presents the scan plan for approval before running.", "https://github.com/trailofbits/skills/tree/main/plugins/static-analysis/skills/semgrep", "Trail of Bits (official)", "Security"),

  skill("Superpowers", "Spec, plan, test-first build and subagent review as one composable workflow.", "https://github.com/obra/superpowers", "obra", "Agent workflow"),
  skill("Matt Pocock Skills", "Small composable engineering skills: grill-me, handoff, tdd and more.", "https://github.com/mattpocock/skills", "Matt Pocock", "Agent workflow"),
  skill("find-skills", "Discover and install agent skills from the open ecosystem; check the publisher before installing.", "https://github.com/vercel-labs/skills", "Vercel Labs (official)", "Agent workflow"),
  skill("OpenAI Skills", "OpenAI's official skill catalogue for its coding agents.", "https://github.com/openai/skills", "OpenAI (official)", "Agent workflow"),

  skill("frontend-design", "Distinctive, production-grade UI guidance so interfaces do not look templated.", "https://github.com/anthropics/skills/tree/main/skills/frontend-design", "Anthropic (official)", "Design & frontend"),
  skill("web-design-guidelines", "Review UI code against Vercel's web interface guidelines: accessibility, focus, forms, motion.", "https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines", "Vercel Labs (official)", "Design & frontend"),
  skill("Figma MCP skills", "Design-to-code skills for the Figma MCP server.", "https://github.com/figma/mcp-server-guide", "Figma (official)", "Design & frontend"),
  skill("Google Stitch Skills", "Turn Stitch designs into code with a DESIGN.md contract.", "https://github.com/google-labs-code/stitch-skills", "Google Labs (official)", "Design & frontend"),
  skill("Angular Skills", "Official Angular guidance for agents building Angular apps.", "https://github.com/angular/skills", "Angular (official)", "Design & frontend"),

  skill("agent-browser", "Browser automation CLI for agents: navigate, click, screenshot and test web apps.", "https://github.com/vercel-labs/agent-browser", "Vercel Labs (official)", "Testing & browser"),
  skill("Playwright CLI skills", "Token-cheap browser testing through Microsoft's Playwright CLI.", "https://github.com/microsoft/playwright-cli", "Microsoft (official)", "Testing & browser"),
  skill("webapp-testing", "Test local web apps with Playwright: behaviour checks, screenshots and browser logs.", "https://github.com/anthropics/skills/tree/main/skills/webapp-testing", "Anthropic (official)", "Testing & browser"),

  skill("Supabase Agent Skills", "Supabase Auth, RLS, migrations and Postgres best practices from Supabase itself.", "https://github.com/supabase/agent-skills", "Supabase (official)", "Backend, database & payments"),
  skill("Prisma Skills", "Prisma ORM and Prisma Postgres guidance, including upgrade paths.", "https://github.com/prisma/skills", "Prisma (official)", "Backend, database & payments"),
  skill("Stripe AI", "Stripe integration best practices, Connect, API upgrades and CLI workflows.", "https://github.com/stripe/ai", "Stripe (official)", "Backend, database & payments"),
  skill("Firebase Agent Skills", "Firebase Auth, Firestore, Functions and hosting guidance from Firebase.", "https://github.com/firebase/agent-skills", "Firebase (official)", "Backend, database & payments"),

  skill("Cloudflare Skills", "Workers, Wrangler, Durable Objects and the Agents SDK from Cloudflare.", "https://github.com/cloudflare/skills", "Cloudflare (official)", "Cloud & DevOps"),
  skill("Google Cloud Skills", "GKE, Cloud Run, auth recipes and Genkit from Google Cloud.", "https://github.com/google/skills", "Google (official)", "Cloud & DevOps"),
  skill("AWS Agent Toolkit", "AWS service selection, IaC and serverless guidance over the AWS MCP server.", "https://github.com/aws/agent-toolkit-for-aws", "AWS (official)", "Cloud & DevOps"),
  skill("Microsoft Azure Skills", "Azure deployment, diagnostics and SDK skills from Microsoft.", "https://github.com/microsoft/azure-skills", "Microsoft (official)", "Cloud & DevOps"),
  skill("Sentry for AI", "Sentry SDK setup, issue debugging and alerts for agents.", "https://github.com/getsentry/sentry-for-ai", "Sentry (official)", "Cloud & DevOps"),

  skill("Gemini Skills", "Gemini API and Live API guidance with deprecated-model guardrails.", "https://github.com/google-gemini/gemini-skills", "Google Gemini (official)", "AI & media"),
  skill("Hugging Face Skills", "Models, datasets, Spaces and inference guidance from Hugging Face.", "https://github.com/huggingface/skills", "Hugging Face (official)", "AI & media"),
  skill("Remotion Best Practices", "Programmatic video with React, the Remotion way.", "https://github.com/remotion-dev/skills", "Remotion (official)", "AI & media"),
  skill("HyperFrames", "HeyGen's skills for generating and editing video with agents.", "https://github.com/heygen-com/hyperframes", "HeyGen (official)", "AI & media"),

  skill("Expo Skills", "Expo Router, native UI and EAS guidance from the Expo team.", "https://github.com/expo/skills", "Expo (official)", "Mobile, MCP & docs"),
  skill("mcp-builder", "Build MCP servers in Python or TypeScript that agents can use well.", "https://github.com/anthropics/skills/tree/main/skills/mcp-builder", "Anthropic (official)", "Mobile, MCP & docs"),
  skill("skill-creator", "Write, test and benchmark your own skills with evals.", "https://github.com/anthropics/skills/tree/main/skills/skill-creator", "Anthropic (official)", "Mobile, MCP & docs"),
  skill("Anthropic Document Skills", "Real PDF, Word, PowerPoint and Excel files: pdf, docx, pptx and xlsx skills.", "https://github.com/anthropics/skills", "Anthropic (official)", "Mobile, MCP & docs"),
];
