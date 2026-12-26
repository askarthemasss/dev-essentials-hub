import { describe, expect, it } from "vitest";
import { parseCsvRecords } from "./csvRecords";

describe("CSV header validation",() => {
  it.each(["name,name\nAda,Lovelace","a,a_1,a\n1,2,3","name,\nAda,Lovelace","name,  \nAda,Lovelace","a,b\n1"])( "rejects ambiguous header/row data: %s", (csv) => {
    expect(() => parseCsvRecords(csv)).toThrow();
  });
  it("keeps quoted values, blank cells and one-column files", () => {
    expect(parseCsvRecords('"last,name",email\n"Doe, Ada",""')).toEqual({columns:["last,name","email"],rows:[{"last,name":"Doe, Ada",email:""}]});
    expect(parseCsvRecords('value\n""')).toEqual({columns:["value"],rows:[{value:""}]});
    expect(parseCsvRecords("a,b\n")).toEqual({columns:["a","b"],rows:[]});
  });
  it("does not assign special keys through the prototype", () => {
    const result = parseCsvRecords("__proto__,constructor\na,b").rows[0];
    expect(Object.prototype.hasOwnProperty.call(result,"__proto__")).toBe(true);
    expect(result["__proto__"]).toBe("a");
  });
});
