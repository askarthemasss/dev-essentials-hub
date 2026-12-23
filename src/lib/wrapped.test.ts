import { describe, expect, it } from "vitest";
import { isWrappedSeason } from "./wrapped";

describe("isWrappedSeason", () => {
  it("is hidden before December 2026", () => {
    expect(isWrappedSeason(new Date(2026, 10, 30, 23, 59))).toBe(false);
  });

  it("shows during December 2026 and January 2027", () => {
    expect(isWrappedSeason(new Date(2026, 11, 1))).toBe(true);
    expect(isWrappedSeason(new Date(2026, 11, 23, 14, 55))).toBe(true);
    expect(isWrappedSeason(new Date(2027, 0, 31, 23, 59))).toBe(true);
  });

  it("auto-hides after 31 January 2027", () => {
    expect(isWrappedSeason(new Date(2027, 1, 1))).toBe(false);
    expect(isWrappedSeason(new Date(2027, 11, 25))).toBe(false);
  });
});
