import { describe, expect, it } from "vitest";
import { resources } from "@/data/resources";
import { dedupeResources, quickOpenResourceValue } from "./quickOpen";

describe("dedupeResources", () => {
  it("keeps a resource listed in two categories once, with both searchable", () => {
    const deduped = dedupeResources([
      { name: "Bundlephobia", description: "Size cost", url: "https://bundlephobia.com/", category: "Performance" },
      { name: "Bundlephobia", description: "Size cost", url: "https://bundlephobia.com/", category: "Packages & Dependencies" },
      { name: "Excalidraw", description: "Whiteboard", url: "https://excalidraw.com/", category: "Diagrams & Whiteboard" },
    ]);

    expect(deduped).toHaveLength(2);
    expect(deduped[0].categories).toEqual(["Performance", "Packages & Dependencies"]);
    expect(quickOpenResourceValue(deduped[0])).toContain("Packages & Dependencies");
  });

  it("covers every resource category, including Wrapped", () => {
    const categories = new Set(dedupeResources(resources).flatMap((r) => r.categories));
    expect(categories.has("2026 Dev Wrapped (seasonal)")).toBe(true);
    expect(categories.size).toBeGreaterThanOrEqual(17);
  });
});
