import { describe, expect, it } from "vitest";
import { parseCron } from "./cron";

describe("five-field cron", () => {
  it("describes constrained hours and repeated whitespace", () => {
    expect(parseCron("*/5 9 * * *").description).toContain("Hour: 09");
    expect(parseCron("*/5 9 * * *").description).toContain("every 5 minutes");
    expect(parseCron(" 0   9 \t* * * ").expression).toBe("0 9 * * *");
  });

  it("validates ranges, lists, steps and supports month and weekday names", () => {
    const result = parseCron("0,15,30 8-16/2 * JAN-MAR MON-FRI");
    expect(result.error).toBe("");
    expect(result.description).toContain("Hour: 08, 10, 12, 14, 16");
    expect(result.description).toContain("Month: JAN, FEB, MAR");
    expect(result.description).toContain("weekday: MON, TUE, WED, THU, FRI");
    expect(parseCron("0 0 * * 7").description).toContain("weekday: SUN");
  });

  it("states day-of-month and weekday semantics and rejects impossible dates", () => {
    expect(parseCron("0 9 1 * MON").description).toContain("OR weekday");
    expect(parseCron("0 9 */2 * MON").description).toContain("AND weekday");
    expect(parseCron("0 9 31 FEB *").error).toContain("never occurs");
    expect(parseCron("0 9 29 FEB *").error).toBe("");
    expect(parseCron("0 9 31 FEB MON").error).toBe("");
  });

  it.each(["61 25 * * *", "* 25 * * *", "*/0 * * * *", "8-2 * * * *", "1,,2 * * * *", "0 0 1 13 *", "0 0 * * 8", "0 0 * * MON#2", "0 0 * * * *", "@daily", "* * * *", ""])(
    "rejects invalid or unsupported expression %s", (input) => {
      expect(parseCron(input).error).not.toBe("");
      expect(parseCron(input).expression).toBe("");
    },
  );
});
