import { describe, expect, it } from "vitest";
import { parseSafeJson } from "./safeJson";
import { formatJson } from "./jsonFormat";
import { formatYaml } from "./yamlFormat";

describe("precision-safe JSON and YAML", () => {
  it("preserves ordinary finite numbers and numeric strings", () => {
    expect(parseSafeJson('{"s":"9007199254740993","a":[0.1,1e-3,9007199254740991,1.00,-0]}'))
      .toEqual({s:"9007199254740993",a:[0.1,0.001,9007199254740991,1,-0]});
    expect(parseSafeJson('"escaped \\"9007199254740993\\""')).toBe('escaped "9007199254740993"');
  });
  it.each(["9007199254740993", "-9007199254740993", "9.007199254740993e15", "1e400", "1e-999","0.123456789012345678"])("rejects %s before using rounded output", (value) => {
    expect(() => parseSafeJson(value)).toThrow(/precision or range/);
    expect(formatJson('{"id":'+value+'}').output).toBe("");
    expect(formatYaml("id: "+value).output).toBe("");
  });
  it.each([
    '{"a":1,"a":2}',
    '{"a":1,"\\u0061":2}',
    '{"outer":[{"x":1,"x":2}]}',
    '{"__proto__":1,"__proto__":2}',
    '{"":1,"":2}',
  ])("rejects duplicate decoded members in %s", (source) => {
    expect(() => parseSafeJson(source)).toThrow(/Duplicate JSON object member name/);
    expect(formatJson(source).output).toBe("");
    expect(formatJson(source).error).toMatch(/Duplicate JSON object member name/);
  });
  it("allows the same property in separate objects and ignores strings as data", () => {
    expect(parseSafeJson('{"a":{"a":1},"b":[{"a":2},{"a":3}],"text":"\\\"a\\\":2 { []"}'))
      .toEqual({a:{a:1},b:[{a:2},{a:3}],text:'"a":2 { []'});
  });
  it("keeps ordinary YAML decimal and hex values", () => {
    expect(formatYaml("a: .5\nb: 0x123").error).toBe("");
  });
});
