import { parseSafeJson, UNSAFE_NUMBER_MESSAGE } from "../src/lib/safeJson.ts";
import type { AgentCapability, CapabilityInput, PropertySchema } from "../src/data/agent-capabilities.ts";

export class ToolFailure extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}
export function fail(message = "Invalid input. Check the tool schema.", code = "INVALID_INPUT"): never {
  throw new ToolFailure(code, message);
}

export const MAX_JSON_DEPTH = 32;
export const MAX_JSON_NODES = 4000;
export const MAX_TOOL_REQUEST_BYTES = 192 * 1024;
export const MAX_TOOL_RESULT_BYTES = 384 * 1024;
const utf8 = new TextEncoder();

export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
export const has = (object: object, key: string): boolean => Object.prototype.hasOwnProperty.call(object, key);
export const sizeInBytes = (text: string) => utf8.encode(text).length;

function propertyValid(value: unknown, schema: PropertySchema): boolean {
  if (schema.type === "string") {
    return typeof value === "string"
      && value.length <= (schema.maxLength ?? Infinity)
      && value.length >= (schema.minLength ?? 0)
      && (!schema.enum || schema.enum.includes(value));
  }
  if (schema.type === "boolean") return typeof value === "boolean";
  return typeof value === "number" && Number.isFinite(value)
    && (schema.type !== "integer" || Number.isSafeInteger(value))
    && value >= (schema.minimum ?? -Infinity) && value <= (schema.maximum ?? Infinity);
}

export function validateArguments(capability: AgentCapability, input: unknown): CapabilityInput {
  if (!isObject(input)) return fail("Arguments must be an object.");
  const fields = Object.entries(input);
  const properties = capability.inputSchema.properties;
  if (fields.length > Object.keys(properties).length || fields.some(([key]) => !has(properties, key))) {
    return fail("Unknown argument; use only fields listed in inputSchema.");
  }
  for (const key of capability.inputSchema.required) {
    if (!has(input, key)) return fail(`Missing required argument: ${key}.`);
  }
  for (const [key, value] of fields) {
    if (!propertyValid(value, properties[key])) return fail(`Invalid argument: ${key}; check its type, values and limits.`);
  }
  if (sizeInBytes(JSON.stringify(input)) > MAX_TOOL_REQUEST_BYTES) return fail("Tool arguments exceed the request size limit.", "LIMIT");
  return input as CapabilityInput;
}

/** Walk iteratively: reject huge/deep JSON before any recursive transforms. */
export function boundJson(value: unknown): number {
  const stack: Array<[unknown, number]> = [[value, 0]];
  let count = 0;
  while (stack.length) {
    const [item, depth] = stack.pop()!;
    if (++count > MAX_JSON_NODES || depth > MAX_JSON_DEPTH) {
      return fail("JSON exceeds the supported complexity limits (32 levels, 4000 nodes).", "LIMIT");
    }
    if (Array.isArray(item)) {
      for (const child of item) stack.push([child, depth + 1]);
    } else if (isObject(item)) {
      for (const child of Object.values(item)) stack.push([child, depth + 1]);
    } else if (item !== null && typeof item !== "string" && typeof item !== "boolean"
      && (typeof item !== "number" || !Number.isFinite(item))) {
      return fail("Input contains a non-JSON value.");
    }
  }
  return count;
}

export function parseJson(text: string): unknown {
  let value: unknown;
  try { value = parseSafeJson(text); }
  catch (error) { return fail(error instanceof RangeError ? UNSAFE_NUMBER_MESSAGE : "Invalid JSON syntax."); }
  boundJson(value);
  return value;
}

export function jsonEqual(first: unknown, second: unknown): boolean {
  if (first === second) return true;
  if (Array.isArray(first) && Array.isArray(second)) {
    return first.length === second.length && first.every((item, index) => jsonEqual(item, second[index]));
  }
  if (isObject(first) && isObject(second)) {
    const entries = Object.entries(first);
    return entries.length === Object.keys(second).length
      && entries.every(([key, value]) => has(second, key) && jsonEqual(value, second[key]));
  }
  return false;
}
export function jsonType(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

export function pointer(path: string, key: string | number): string {
  return `${path}/${String(key).replace(/~/g, "~0").replace(/\//g, "~1")}`;
}
