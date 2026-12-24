import { describe, expect, it } from "vitest";
import { ghSecureCommands, securityCategories, securityChecklist, securityTools } from "./security";

describe("security directory", () => {
  it("lists 19 tools across 7 categories", () => {
    expect(securityTools).toHaveLength(19);
    expect(securityCategories).toHaveLength(7);
    for (const category of securityCategories) {
      expect(securityTools.some((t) => t.category === category)).toBe(true);
    }
  });

  it("every tool has an exact official URL, publisher and badge", () => {
    for (const tool of securityTools) {
      expect(tool.url).toMatch(/^https:\/\//);
      expect(tool.publisher.length).toBeGreaterThan(0);
      expect(tool.badge.length).toBeGreaterThan(0);
    }
    expect(securityTools[0].url).toBe("https://github.com/GitHubSecurityLab/gh-secure");
  });

  it("has no duplicate name+url pairs", () => {
    const keys = securityTools.map((t) => `${t.name}|${t.url}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("gh secure commands preview before applying, checklist covers the basics", () => {
    expect(ghSecureCommands).toContain("gh secure --yes --dry-run");
    expect(securityChecklist).toHaveLength(8);
  });
});
