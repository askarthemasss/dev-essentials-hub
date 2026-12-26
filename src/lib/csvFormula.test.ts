import { describe, expect, it } from "vitest";
import Papa from "papaparse";
import { CSV_FORMULA_START, hasSpreadsheetHeaderCollision } from "./csvFormula";

describe("spreadsheet-safe multiline CSV", () => {
  it.each(["=1+1\nrest","\n=2+2","\tvalue","  +1","＝1+1","\uFEFF@abc"])("masks text fields and headers: %s",(value) => {
    const csv = Papa.unparse({fields:[value],data:[[value]]},{escapeFormulae:CSV_FORMULA_START});
    const parsed = Papa.parse<string[]>(csv,{header:false,delimiter:","});
    expect(parsed.data).toEqual([["'"+value],["'"+value]]);
  });
  it("keeps normal text and numeric negative values unmodified", () => {
    expect(Papa.unparse({fields:["number","plain"],data:[[-42,"  plain text"]]}, {escapeFormulae:CSV_FORMULA_START})).toBe('number,plain\r\n-42,"  plain text"');
  });
});

it("detects a collision with an already escaped header", () => {
  expect(hasSpreadsheetHeaderCollision(["=amount","'=amount"])).toBe(true);
  expect(hasSpreadsheetHeaderCollision(["=amount","total"])).toBe(false);
});
