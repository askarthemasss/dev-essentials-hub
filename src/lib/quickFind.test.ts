import { describe, expect, it } from "vitest";
import { normalizeFind, searchQuickFind, quickFindEntries } from "./quickFind";
import { agentCapabilities } from "@/data/agent-capabilities";

const results = (query: string) => searchQuickFind(query).groups.flatMap((group) => group.entries);

describe("Quick Find", () => {
  it("normalizes punctuation, Unicode marks and case", () => {
    expect(normalizeFind(" JŚON__FORMAT ")).toBe("json format");
    expect(results("  JŚON__FORMAT ")[0]?.id).toBe("mcp:json_format");
  });

  it("ranks direct names and aliases before incidental description matches", () => {
    expect(results("uuid")[0]?.id).toBe("tool:uuid-generator");
    expect(results("GUID")[0]?.id).toBe("tool:uuid-generator");
    expect(results("excalidraw")[0]?.kind).toBe("Resources");
    expect(results("pretty print json")[0]?.id).toBe("tool:json-formatter");
    expect(results("regular expression")[0]?.id).toBe("tool:regex-tester");
  });

  it("indexes every actual callable operation and points to its filtered Agent Hub", () => {
    for (const cap of agentCapabilities) {
      const entry = quickFindEntries.find((candidate) => candidate.id === `mcp:${cap.name}`);
      expect(entry?.target).toEqual({ path: `/agents?mode=callable&q=${encodeURIComponent(cap.name)}#catalog` });
    }
  });

  it("separately labels opt-in social operations",()=>{
    expect(results("social_search")[0]).toMatchObject({id:"mcp:social_search",kind:"Social data operations"});
  });

  it("groups matches and offers real mapped related operations without duplicate entries", () => {
    const found = searchQuickFind("json formatter");
    expect(found.groups[0].entries[0].id).toBe("tool:json-formatter");
    const related = found.groups.find((group) => group.heading === "Related suggestions");
    expect(related?.entries.some((entry) => entry.id === "mcp:json_format")).toBe(true);
    const ids = found.groups.flatMap((group) => group.entries.map((entry) => entry.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(searchQuickFind("json").groups.some((group) => group.heading === "Local MCP operations")).toBe(true);
  });

  it("shows a useful initial state and no suggestions for completely unmatched queries", () => {
    expect(searchQuickFind(" ").groups[0].heading).toBe("Pages");
    expect(searchQuickFind("zzxqwerewq").groups).toEqual([]);
    expect(searchQuickFind("!!!").groups).toEqual([]);
    expect(searchQuickFind("x".repeat(10_000)).count).toBe(0);
  });
});
