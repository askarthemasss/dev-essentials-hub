import { describe, expect, it } from "vitest";
import { skillCategories, skills } from "./skills";

describe("skills directory", () => {
  it("lists 32 skills across 8 categories", () => {
    expect(skills).toHaveLength(32);
    expect(skillCategories).toHaveLength(8);
    for (const category of skillCategories) {
      expect(skills.some((s) => s.category === category)).toBe(true);
    }
  });

  it("every skill has an exact GitHub URL and install pinned to it", () => {
    for (const skill of skills) {
      expect(skill.url).toMatch(/^https:\/\/github\.com\/[^/]+\/[^/]+/);
      expect(skill.install).toBe(`npx skills add ${skill.url}`);
      expect(skill.publisher.length).toBeGreaterThan(0);
    }
  });

  it("has no duplicate name+url pairs", () => {
    const keys = skills.map((s) => `${s.name}|${s.url}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
