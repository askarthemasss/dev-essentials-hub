import { describe, expect, it } from "vitest";
import { inferSchema, structuralDiff, validateSchema } from "./jsonTools";
import { boundJson, ToolFailure } from "./structuredData";
import { parseSafeJson } from "./safeJson";

describe("shared structured data transformations", () => {
  it("compares objects independently of key order and escapes JSON pointers", () => {
    expect(structuralDiff({b:2,a:1},{a:1,b:2}).equal).toBe(true);
    expect(structuralDiff({"a/b~c":1},{"a/b~c":2}).changes)
      .toEqual([{path:"/a~1b~0c",type:"changed",before:1,after:2}]);
  });
  it("bounds large diffs and long values", () => {
    const diff = structuralDiff(Array.from({length:101},()=>0),Array.from({length:101},()=>1));
    expect(diff).toMatchObject({totalChanges:101,truncated:true});
    expect(diff.changes).toHaveLength(100);
    expect(structuralDiff("a".repeat(1025),"b").changes[0].before).toMatchObject({omitted:true});
  });
  it("infers conservative schemas without overfitting mixed samples", () => {
    expect(inferSchema({id:1,list:[true,true],mixed:[1,"a"]})).toEqual({
      type:"object",required:["id","list","mixed"],
      properties:{id:{type:"integer"},list:{type:"array",items:{type:"boolean"}},mixed:{type:"array",items:{}}},
    });
  });
  it("preserves every own property and accepts mixed nested samples", () => {
    const sample = parseSafeJson('{"__proto__":"ordinary name","constructor":1,"items":[{"a":1},{"b":2}]}');
    const schema = inferSchema(sample);
    expect(schema).toEqual(JSON.parse(
      '{"type":"object","properties":{"__proto__":{"type":"string"},"constructor":{"type":"integer"},"items":{"type":"array","items":{}}},"required":["__proto__","constructor","items"]}',
    ));
    expect(Object.prototype.hasOwnProperty.call(schema.properties, "__proto__")).toBe(true);
    expect(validateSchema(sample, schema).valid).toBe(true);
  });
  it("validates supported schema constraints independently of MCP", () => {
    const schema = {type:"object",properties:{id:{type:"integer",minimum:1},name:{type:"string",minLength:2}},required:["id","name"],additionalProperties:false};
    expect(validateSchema({id:1,name:"Ada"},schema).valid).toBe(true);
    expect(validateSchema({id:0,name:"a",other:true},schema).errors).toEqual([
      {path:"/id",rule:"minimum"},{path:"/name",rule:"minLength"},{path:"/other",rule:"additionalProperties"},
    ]);
    expect(() => validateSchema("x",{pattern:".*"})).toThrow(ToolFailure);
  });
  it("rejects unsupported values and over-complex data before recursive transforms", () => {
    let deep: unknown = "end";
    for (let i=0;i<34;i++) deep = [deep];
    expect(() => boundJson(deep)).toThrow(/complexity limits/);
    expect(() => inferSchema(deep)).toThrow(/complexity limits/);
    expect(() => structuralDiff(deep,[])).toThrow(/complexity limits/);
    expect(() => validateSchema(Infinity,{})).toThrow(/non-JSON/);
  });
});
