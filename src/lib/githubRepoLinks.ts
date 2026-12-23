/**
 * Parse a GitHub repository reference and build per-service links for it.
 * Accepts a full URL (with or without scheme/subpaths), an SSH clone URL,
 * or the short `owner/repo` form. Returns null for anything else.
 */
export interface GitHubRepo {
  owner: string;
  repo: string;
}

export interface GitHubRepoLink {
  name: string;
  description: string;
  url: string;
}

const OWNER_REPO = /^([A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)\/([A-Za-z0-9._-]+)$/;

export function parseGitHubRepo(input: string): GitHubRepo | null {
  const value = input.trim();
  if (!value) return null;

  const ssh = value.match(/^git@github\.com:([^/]+)\/(.+?)(?:\.git)?$/i);
  if (ssh) {
    const match = `${ssh[1]}/${ssh[2]}`.match(OWNER_REPO);
    return match ? { owner: match[1], repo: match[2].replace(/\.git$/, "") } : null;
  }

  const withoutScheme = value.replace(/^https?:\/\//i, "");
  const path = withoutScheme.replace(/^(?:www\.)?github\.com\//i, "");
  if (path === withoutScheme && /^[a-z0-9.-]+\.[a-z]{2,}\//i.test(withoutScheme)) {
    // Some other host — not a GitHub reference.
    return null;
  }

  const segments = path.split(/[/?#]/).filter(Boolean);
  if (segments.length < 2) return null;
  const match = `${segments[0]}/${segments[1]}`.match(OWNER_REPO);
  if (!match) return null;
  return { owner: match[1], repo: match[2].replace(/\.git$/, "") };
}

export function githubRepoLinks({ owner, repo }: GitHubRepo): GitHubRepoLink[] {
  const slug = `${owner}/${repo}`;
  const repoUrl = `https://github.com/${slug}`;
  return [
    { name: "GitDiagram", description: "Interactive architecture diagram of the codebase.", url: `https://gitdiagram.com/${slug}` },
    { name: "DeepWiki", description: "AI wiki with diagrams and Q&A for this repo.", url: `https://deepwiki.com/${slug}` },
    { name: "Google Code Wiki", description: "Gemini-written wiki; popular repos only.", url: `https://codewiki.google/github.com/${slug}` },
    { name: "github.dev", description: "Edit in official browser VS Code.", url: `https://github.dev/${slug}` },
    { name: "GitHub1s", description: "Read-only VS Code view, no sign-in.", url: `https://github1s.com/${slug}` },
    { name: "Sourcegraph", description: "Code search and navigation for this repo.", url: `https://sourcegraph.com/github.com/${slug}` },
    { name: "StackBlitz", description: "Run the project in the browser without cloning.", url: `https://stackblitz.com/github/${slug}` },
    { name: "GitHub Codespaces", description: "Open a full cloud dev environment.", url: `https://codespaces.new/${slug}` },
    { name: "GitIngest", description: "Whole repo as one prompt-sized text file.", url: `https://gitingest.com/${slug}` },
    { name: "Repomix", description: "Pack the repo for an LLM; paste the repo name there.", url: "https://repomix.com/" },
    { name: "GitMCP", description: "MCP endpoint so an AI agent can query this repo.", url: `https://gitmcp.io/${slug}` },
    {
      name: "DownGit",
      description: "Download the repo, a folder or a file as a ZIP.",
      url: `https://minhaskamal.github.io/DownGit/#/home?url=${encodeURIComponent(repoUrl)}`,
    },
    { name: "Star History", description: "Stars for this repo charted over time.", url: `https://www.star-history.com/#${slug}&Date` },
  ];
}
