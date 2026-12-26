import { describe, expect, it } from "vitest";
import { agentCapabilities, isMcpExecutable } from "@/data/agent-capabilities";
import { socialToolDefinitions } from "@/data/social-capabilities";
import { tools } from "@/data/tools";
import { resources } from "@/data/resources";
import { skills } from "@/data/skills";
import { securityTools } from "@/data/security";
import { agentCatalog, parseCatalogMode, searchAgentCatalog } from "./agentCatalog";

describe("Agent Hub capability catalog", () => {
  it("only advertises executable operations registered in the shared manifest", () => {
    const callable = agentCatalog.filter((entry) => entry.mode === "callable");
    expect(callable.length).toBe(agentCapabilities.length + socialToolDefinitions.length);
    expect(callable.map((entry) => entry.capability.name)).toEqual([...agentCapabilities, ...socialToolDefinitions].map((entry) => entry.name));
    expect(callable.every((entry) => Object.keys(entry.capability.inputSchema.properties).length > 0)).toBe(true);
  });
  it("preserves every existing browser tool and precisely labels non-executable ones", () => {
    const browser = agentCatalog.filter((entry) => entry.mode === "browser");
    expect(browser.map((entry) => entry.toolId)).toEqual(tools.filter((tool) => !isMcpExecutable(tool.id)).map((tool) => tool.id));
    for (const entry of browser) expect(entry.uri).toBe(`aitoolbox://catalog/tools/${entry.toolId}`);
    for (const tool of tools) expect(isMcpExecutable(tool.id) || browser.some((entry) => entry.toolId === tool.id)).toBe(true);
  });
  it("includes the original resource, skill and security catalog references", () => {
    expect(agentCatalog.filter((entry) => entry.mode === "reference")).toHaveLength(resources.length + skills.length + securityTools.length);
    expect(new Set(agentCatalog.map((entry) => entry.id)).size).toBe(agentCatalog.length);
  });
  it("searches operation IDs, descriptive text and category; filters remain distinct", () => {
    expect(searchAgentCatalog("JSON     format", "callable").map((entry) => entry.id)).toContain("callable:json_format");
    expect(searchAgentCatalog(" JSON_FORMAT ", "callable").map((entry) => entry.id)).toEqual(["callable:json_format"]);
    expect(searchAgentCatalog("json_format", "reference")).toEqual([]);
    expect(searchAgentCatalog("xxxxxxxxxx", "all")).toEqual([]);
    expect(parseCatalogMode("unknown")).toBe("all");
    expect(parseCatalogMode(null)).toBe("all");
    expect(parseCatalogMode("browser")).toBe("browser");
  });
});
