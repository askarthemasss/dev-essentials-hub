import { describe, expect, it } from "vitest";
import { githubRepoLinks, parseGitHubRepo } from "./githubRepoLinks";

describe("parseGitHubRepo", () => {
  it("parses full URLs, subpaths, ssh and shorthand", () => {
    expect(parseGitHubRepo("https://github.com/facebook/react")).toEqual({ owner: "facebook", repo: "react" });
    expect(parseGitHubRepo("github.com/facebook/react/tree/main/packages")).toEqual({ owner: "facebook", repo: "react" });
    expect(parseGitHubRepo("https://github.com/facebook/react.git")).toEqual({ owner: "facebook", repo: "react" });
    expect(parseGitHubRepo("git@github.com:facebook/react.git")).toEqual({ owner: "facebook", repo: "react" });
    expect(parseGitHubRepo("facebook/react")).toEqual({ owner: "facebook", repo: "react" });
    expect(parseGitHubRepo("  https://github.com/vercel/next.js?tab=readme  ")).toEqual({ owner: "vercel", repo: "next.js" });
  });

  it("rejects empty, partial and non-GitHub input", () => {
    for (const value of ["", "  ", "facebook", "https://github.com/facebook", "https://example.com/facebook/react", "not a repo"]) {
      expect(parseGitHubRepo(value)).toBeNull();
    }
  });
});

describe("githubRepoLinks", () => {
  it("builds the verified per-service URL patterns", () => {
    const links = Object.fromEntries(
      githubRepoLinks({ owner: "facebook", repo: "react" }).map((link) => [link.name, link.url]),
    );
    expect(links["GitDiagram"]).toBe("https://gitdiagram.com/facebook/react");
    expect(links["DeepWiki"]).toBe("https://deepwiki.com/facebook/react");
    expect(links["Google Code Wiki"]).toBe("https://codewiki.google/github.com/facebook/react");
    expect(links["github.dev"]).toBe("https://github.dev/facebook/react");
    expect(links["GitHub1s"]).toBe("https://github1s.com/facebook/react");
    expect(links["Sourcegraph"]).toBe("https://sourcegraph.com/github.com/facebook/react");
    expect(links["StackBlitz"]).toBe("https://stackblitz.com/github/facebook/react");
    expect(links["GitHub Codespaces"]).toBe("https://codespaces.new/facebook/react");
    expect(links["GitIngest"]).toBe("https://gitingest.com/facebook/react");
    expect(links["GitMCP"]).toBe("https://gitmcp.io/facebook/react");
    expect(links["DownGit"]).toContain("url=https%3A%2F%2Fgithub.com%2Ffacebook%2Freact");
    expect(links["Star History"]).toBe("https://www.star-history.com/#facebook/react&Date");
  });
});
