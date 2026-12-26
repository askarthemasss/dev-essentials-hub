import { boundJson, fail, has, isObject, jsonEqual, jsonType, pointer, sizeInBytes } from "./structuredData.ts";

const MAX_DIFFS = 100;
function preview(value: unknown): unknown {
  return sizeInBytes(JSON.stringify(value)) <= 1024 ? value : { omitted: true, reason: "Value exceeds 1024 bytes" };
}
export function structuralDiff(before: unknown, after: unknown) {
  boundJson(before);
  boundJson(after);
  const changes: Array<{ path: string; type: "added" | "removed" | "changed"; before?: unknown; after?: unknown }> = [];
  let count = 0;
  const add = (change: (typeof changes)[number]) => { count++; if (changes.length < MAX_DIFFS) changes.push(change); };
  const walk = (a: unknown, b: unknown, path: string) => {
    if (a === b) return;
    if (Array.isArray(a) && Array.isArray(b)) {
      for (let index = 0; index < Math.max(a.length, b.length); index++) {
        const next = pointer(path, index);
        if (index >= a.length) add({ path: next, type: "added", after: preview(b[index]) });
        else if (index >= b.length) add({ path: next, type: "removed", before: preview(a[index]) });
        else walk(a[index], b[index], next);
      }
    } else if (isObject(a) && isObject(b)) {
      for (const key of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) {
        const next = pointer(path, key);
        if (!has(a, key)) add({ path: next, type: "added", after: preview(b[key]) });
        else if (!has(b, key)) add({ path: next, type: "removed", before: preview(a[key]) });
        else walk(a[key], b[key], next);
      }
    } else add({ path, type: "changed", before: preview(a), after: preview(b) });
  };
  walk(before, after, "");
  return { equal: count === 0, totalChanges: count, truncated: count > MAX_DIFFS, changes, note: "Paths are JSON Pointers; array changes use indices, not inferred moves." };
}

export function inferSchema(value: unknown): Record<string, unknown> {
  boundJson(value);
  return infer(value);
}

function infer(value: unknown): Record<string, unknown> {
  const type = jsonType(value);
  if (Array.isArray(value)) {
    if (!value.length) return { type: "array", items: {} };
    const candidates = value.map(infer);
    const first = candidates[0];
    // Do not overfit heterogeneous arrays. A conservative unconstrained items
    // schema remains valid and is accepted by the bounded validator below.
    return { type, items: candidates.every((item) => jsonEqual(first, item)) ? first : {} };
  }
  if (isObject(value)) return {
    type: "object",
    properties: Object.fromEntries(Object.entries(value).map(([key, item]) => [key, infer(item)])),
    required: Object.keys(value),
  };
  return { type: Number.isSafeInteger(value) ? "integer" : type };
}

const types = ["object","array","string","number","integer","boolean","null"];
const schemaKeywords = new Set(["type","properties","required","additionalProperties","items","enum","const",
  "minLength","maxLength","minItems","maxItems","minProperties","maxProperties","minimum","maximum",
  "title","description","$schema"]);
const countKeywords = ["minLength","maxLength","minItems","maxItems","minProperties","maxProperties"];
const pairs = [["minLength","maxLength"],["minItems","maxItems"],["minProperties","maxProperties"],["minimum","maximum"]];

function checkSchema(schema: unknown): void {
  if (!isObject(schema)) return fail("Schema nodes must be objects.", "UNSUPPORTED_SCHEMA");
  if (Object.keys(schema).some((key) => !schemaKeywords.has(key))) {
    return fail("Schema contains an unsupported keyword. References, patterns, combinators and external schemas are not supported.", "UNSUPPORTED_SCHEMA");
  }
  if (has(schema,"type") && (typeof schema.type !== "string" || !types.includes(schema.type))) return fail("Unsupported schema type.", "UNSUPPORTED_SCHEMA");
  if (has(schema,"properties")) {
    if (!isObject(schema.properties)) return fail("Schema properties must be an object.", "UNSUPPORTED_SCHEMA");
    Object.values(schema.properties).forEach(checkSchema);
  }
  if (has(schema,"items")) checkSchema(schema.items);
  if (has(schema,"additionalProperties") && typeof schema.additionalProperties !== "boolean") {
    return fail("additionalProperties must be boolean in this subset.", "UNSUPPORTED_SCHEMA");
  }
  if (has(schema,"required") && (!Array.isArray(schema.required) || schema.required.some((key) => typeof key !== "string")
    || new Set(schema.required).size !== schema.required.length)) return fail("required must contain unique strings.", "UNSUPPORTED_SCHEMA");
  if (has(schema,"enum") && (!Array.isArray(schema.enum) || schema.enum.length < 1 || schema.enum.length > 50)) {
    return fail("enum must contain 1–50 values.", "UNSUPPORTED_SCHEMA");
  }
  for (const key of countKeywords) {
    if (has(schema,key) && (typeof schema[key] !== "number" || !Number.isSafeInteger(schema[key]) || Number(schema[key]) < 0)) {
      return fail("Schema size constraints must be nonnegative safe integers.", "UNSUPPORTED_SCHEMA");
    }
  }
  for (const key of ["minimum","maximum"]) {
    if (has(schema,key) && (typeof schema[key] !== "number" || !Number.isFinite(schema[key]))) {
      return fail("Schema range constraints must be finite numbers.", "UNSUPPORTED_SCHEMA");
    }
  }
  for (const [min,max] of pairs) {
    if (has(schema,min) && has(schema,max) && Number(schema[min]) > Number(schema[max])) {
      return fail("Schema minimum exceeds its maximum.", "UNSUPPORTED_SCHEMA");
    }
  }
  for (const key of ["title","description","$schema"]) {
    if (has(schema,key) && typeof schema[key] !== "string") return fail("Schema annotations must be strings.", "UNSUPPORTED_SCHEMA");
  }
}

/** Intentionally not a complete JSON Schema implementation. No schema code,
 * network requests, dynamic regex, or external references are evaluated. */
export function validateSchema(value: unknown, schema: unknown) {
  boundJson(value);
  boundJson(schema);
  checkSchema(schema);
  const errors: Array<{ path: string; rule: string }> = [];
  let totalErrors = 0;
  let visits = 0;
  const error = (path: string, rule: string) => {
    totalErrors++;
    if (errors.length < 100) errors.push({ path, rule });
  };
  const walk = (node: unknown, definition: Record<string, unknown>, path: string) => {
    if (++visits > 10_000) return fail("Schema validation exceeded its work budget.", "LIMIT");
    const type = jsonType(node);
    if (definition.type && (definition.type === "integer" ? typeof node !== "number" || !Number.isInteger(node) : type !== definition.type)) {
      error(path, "type");
      return;
    }
    if (has(definition,"const") && !jsonEqual(definition.const, node)) error(path,"const");
    if (Array.isArray(definition.enum) && !definition.enum.some((item) => jsonEqual(item,node))) error(path,"enum");
    const compare = (amount: number, min: string, max: string) => {
      if (has(definition,min) && amount < Number(definition[min])) error(path,min);
      if (has(definition,max) && amount > Number(definition[max])) error(path,max);
    };
    if (typeof node === "number") compare(node,"minimum","maximum");
    if (typeof node === "string") compare(Array.from(node).length,"minLength","maxLength");
    if (Array.isArray(node)) {
      compare(node.length,"minItems","maxItems");
      if (isObject(definition.items)) node.forEach((item, index) => walk(item, definition.items as Record<string, unknown>, pointer(path,index)));
    }
    if (isObject(node)) {
      compare(Object.keys(node).length,"minProperties","maxProperties");
      if (Array.isArray(definition.required)) for (const key of definition.required as string[]) {
        if (!has(node,key)) error(pointer(path,key),"required");
      }
      const properties = isObject(definition.properties) ? definition.properties : {};
      for (const [key,item] of Object.entries(node)) {
        if (has(properties,key)) walk(item,properties[key] as Record<string, unknown>,pointer(path,key));
        else if (definition.additionalProperties === false) error(pointer(path,key),"additionalProperties");
      }
    }
  };
  walk(value,schema as Record<string, unknown>,"");
  return { valid: totalErrors === 0, totalErrors, truncated: totalErrors > 100, errors, subset: "AIToolbox bounded JSON Schema subset" };
}
