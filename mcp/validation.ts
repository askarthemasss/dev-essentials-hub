import { parseSafeJson, UNSAFE_NUMBER_MESSAGE, DUPLICATE_JSON_KEY_MESSAGE } from "../src/lib/safeJson.ts";
import type { AgentCapability, CapabilityInput, PropertySchema } from "../src/data/agent-capabilities.ts";
import { boundJson, fail, has, isObject, sizeInBytes } from "../src/lib/structuredData.ts";
export { boundJson, fail, has, isObject, jsonEqual, jsonType, pointer, sizeInBytes, ToolFailure, MAX_JSON_DEPTH, MAX_JSON_NODES } from "../src/lib/structuredData.ts";

export const MAX_TOOL_REQUEST_BYTES = 192 * 1024;
export const MAX_TOOL_RESULT_BYTES = 384 * 1024;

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

export function parseJson(text: string): unknown {
  let value: unknown;
  try { value = parseSafeJson(text); }
  catch (error) {
    if (error instanceof SyntaxError && error.message === DUPLICATE_JSON_KEY_MESSAGE) return fail(DUPLICATE_JSON_KEY_MESSAGE);
    return fail(error instanceof RangeError ? UNSAFE_NUMBER_MESSAGE : "Invalid JSON syntax.");
  }
  boundJson(value);
  return value;
}
