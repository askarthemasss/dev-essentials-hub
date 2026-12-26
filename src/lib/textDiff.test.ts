import { describe, expect, it } from "vitest";
import { DiffLimitError, diffLines } from "./textDiff";

describe("diffLines", () => {
  it("reports identical text as unchanged", () => {
    expect(diffLines("a\nb", "a\nb")).toEqual([
      { type: "same", text: "a" },
      { type: "same", text: "b" },
    ]);
  });

  it("does not shift lines after an insertion", () => {
    expect(diffLines("a\nc", "a\nb\nc")).toEqual([
      { type: "same", text: "a" },
      { type: "add", text: "b" },
      { type: "same", text: "c" },
    ]);
  });

  it("reports removals", () => {
    expect(diffLines("a\nb\nc", "a\nc")).toEqual([
      { type: "same", text: "a" },
      { type: "remove", text: "b" },
      { type: "same", text: "c" },
    ]);
  });

  it("represents a replacement as a removal followed by an addition", () => {
    expect(diffLines("old", "new")).toEqual([
      { type: "remove", text: "old" },
      { type: "add", text: "new" },
    ]);
  });

  it("compares a 3,500-line file with one changed line without a full matrix", () => {
    const lines = Array.from({ length: 3500 }, (_, i) => `line ${i}`);
    const before = lines.join("\n");
    lines[1749] = "changed line";
    const diff = diffLines(before, lines.join("\n"));
    expect(diff.filter((line) => line.type !== "same")).toEqual([
      { type: "remove", text: "line 1749" }, { type: "add", text: "changed line" },
    ]);
    expect(diff).toHaveLength(3501);
  });

  it("rejects a large unrelated comparison before allocating a matrix", () => {
    const left = Array.from({ length: 3500 }, (_, i) => `left ${i}`).join("\n");
    const right = Array.from({ length: 3500 }, (_, i) => `right ${i}`).join("\n");
    expect(() => diffLines(left, right)).toThrow(DiffLimitError);
    expect(() => diffLines("x\n".repeat(5001), "")).toThrow(/5,000 lines/);
    expect(() => diffLines("x".repeat(1_000_001), "")).toThrow(/1,000,000 characters/);
  });

  it("keeps a shared suffix after a replacement amid duplicate lines", () => {
    const result = diffLines("same\na\nsame\nlast", "same\nsame\nb\nlast");
    expect(result.filter((item) => item.type !== "add").map((item) => item.text).join("\n")).toBe("same\na\nsame\nlast");
    expect(result.filter((item) => item.type !== "remove").map((item) => item.text).join("\n")).toBe("same\nsame\nb\nlast");
  });

  it("handles empty inputs", () => {
    expect(diffLines("", "a")).toEqual([
      { type: "remove", text: "" },
      { type: "add", text: "a" },
    ]);
    expect(diffLines("a", "")).toEqual([
      { type: "remove", text: "a" },
      { type: "add", text: "" },
    ]);
  });
});
