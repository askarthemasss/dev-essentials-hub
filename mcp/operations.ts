import { DUPLICATE_JSON_KEY_MESSAGE } from "../src/lib/safeJson.ts";
import { CSV_FORMULA_START, hasSpreadsheetHeaderCollision } from "../src/lib/csvFormula.ts";
import { parseCsvRecords } from "../src/lib/csvRecords.ts";
import { normalizeYamlNumbers } from "../src/lib/safeYamlNumbers.ts";
import { createHash } from "node:crypto";
import { isScalar, parseDocument, stringify, visit } from "yaml";
import Papa from "papaparse";
import { agentCapabilities, type CapabilityInput } from "../src/data/agent-capabilities.ts";
import { encodeBase64, encodeHex, decodeUtf8Text } from "../src/lib/encoding.ts";
import { countGraphemes, countWords } from "../src/lib/textStats.ts";
import { evaluateJsonPath } from "../src/lib/jsonPath.ts";
import { jsonToTypeScript } from "../src/lib/jsonToTs.ts";
import { diffLines } from "../src/lib/textDiff.ts";
import { parseBigIntInBase, formatBigIntInBase } from "../src/lib/numberBase.ts";
import { parseIp, parseCidr, getSubnet, classifyIp } from "../src/lib/ip.ts";
import { formatMacAddress } from "../src/lib/mac.ts";
import { convertRomanInput } from "../src/lib/roman.ts";
import { parseCron } from "../src/lib/cron.ts";
import { readCatalog, searchCatalog, type CatalogKind } from "./catalog.ts";
import { inferSchema, structuralDiff, validateSchema } from "./json-tools.ts";
import { boundJson, fail, isObject, has, jsonType, parseJson, sizeInBytes, ToolFailure, validateArguments, MAX_TOOL_RESULT_BYTES } from "./validation.ts";

type Handler = (input: CapabilityInput) => unknown;
const s = (input: CapabilityInput, key: string) => input[key] as string;
const n = (input: CapabilityInput, key: string) => input[key] as number;
const value = (text: string) => ({ text });

function decodeBase64Text(text: string): string {
  const clean = text.replace(/\s+/g,"");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(clean) || clean.length % 4 === 1 || (clean.includes("=") && clean.length % 4 !== 0)) return fail("Invalid Base64.");
  const bytes = Buffer.from(clean,"base64");
  if (bytes.toString("base64").replace(/=+$/,"") !== clean.replace(/=+$/,"")) return fail("Invalid Base64.");
  return decodeUtf8Text(bytes);
}
function decodeHexText(text: string): string {
  const clean = text.replace(/\s+/g,"");
  if (!/^[a-f0-9]*$/i.test(clean) || clean.length % 2 !== 0) return fail("Invalid hexadecimal.");
  return decodeUtf8Text(Buffer.from(clean,"hex"));
}

function yamlToJson(text: string) {
  const document = parseDocument(text, { uniqueKeys: true, strict: true, intAsBigInt: true });
  if (document.errors.length || document.warnings.length) return fail("YAML syntax, tag or key validation failed.");
  visit(document, {
    Alias() { return fail("YAML aliases are not allowed."); },
    Pair(_, pair) { if (!isScalar(pair.key) || typeof pair.key.value !== "string") return fail("YAML map keys must be strings."); },
    Node(_, node) {
      if ("tag" in node && node.tag) return fail("Explicit YAML tags are not allowed.");
    },
  });
  normalizeYamlNumbers(document);
  let data: unknown;
  try { data = document.toJS({ maxAliasCount: 0 }); } catch { return fail("YAML aliases or unsupported structures are not allowed."); }
  // YAML permits non-string keys, aliases and special values; only retain
  // unambiguous JSON-representable maps, arrays, scalars.
  boundJson(data);
  return { data, text: JSON.stringify(data, null, 2) };
}

function csvToJson(text: string) {
  let parsed: ReturnType<typeof parseCsvRecords>;
  try { parsed = parseCsvRecords(text); } catch { return fail("CSV requires unique nonempty headers and rectangular rows."); }
  const { columns, rows } = parsed;
  if (rows.length > 1000 || rows.length * columns.length > 4000) return fail("CSV exceeds supported row/cell limits.", "LIMIT");
  return { columns, rows };
}
function jsonToCsv(text: string) {
  const data = parseJson(text);
  if (!Array.isArray(data) || data.length === 0 || data.length > 1000 || !data.every(isObject)) return fail("Use a nonempty array of flat objects (maximum 1000 rows).");
  const columns = Array.from(new Set(data.flatMap((row) => Object.keys(row))));
  if (!columns.length || columns.some((column) => !column.trim()) || columns.length * data.length > 4000) return fail("CSV requires nonempty column names within the 4000-cell limit.", "LIMIT");
  if (hasSpreadsheetHeaderCollision(columns)) return fail("Spreadsheet-safe escaping would create duplicate headers; rename the columns.");
  const rows = data.map((row) => columns.map((column) => {
    const item = has(row, column) ? row[column] : null;
    if (item !== null && typeof item === "object") return fail("CSV cells must be scalar JSON values.");
    return item === null ? "" : item as string | number | boolean;
  }));
  // Quote fields and escape spreadsheet formulas defensively. Announce this
  // behavior so callers know text fields may change; numeric values are not formulas.
  return { columns, text: Papa.unparse({ fields: columns, data: rows }, { newline: "\r\n", quotes: true, escapeFormulae: CSV_FORMULA_START }),
    note: "CSV fields that could be interpreted as spreadsheet formulas are prefixed with an apostrophe." };
}

type SecretFinding = { start: number; end: number; kind: string };
function findLikelySecrets(text: string): SecretFinding[] {
  const findings: SecretFinding[] = [];
  const add = (kind: string, start: number, end: number) => {
    if (end <= start || /^(?:<[^>]{1,64}>|\[REDACTED\])$/.test(text.slice(start, end))) return;
    findings.push({ kind, start, end });
  };
  // Recognize both assignment and common quoted configuration keys. Find
  // value boundaries explicitly instead of truncating at a regex length cap.
  const assignment = /(?:"(?:api[_-]?key|secret|token|password|authorization)"|'(?:api[_-]?key|secret|token|password|authorization)'|\b(?:api[_-]?key|secret|token|password|authorization)\b)\s*[:=]\s*/gi;
  for (const match of text.matchAll(assignment)) {
    let start = match.index! + match[0].length;
    const quote = text[start];
    if (quote === '"' || quote === "'") {
      start++;
      let end = start;
      while (end < text.length && text[end] !== quote) {
        if (text[end] === "\\") end = Math.min(end + 2, text.length);
        else end++;
      }
      // If a quote is unfinished, mask the whole remainder rather than leak
      // a suffix of a credential that was recognized.
      add("credential_assignment", start, end);
    } else {
      const remainder = text.slice(start);
      const bearer = /^Bearer[ \t]+/i.exec(remainder);
      if (bearer) start += bearer[0].length;
      const token = /^[^\s,;]+/.exec(text.slice(start));
      if (token) add("credential_assignment", start, start + token[0].length);
    }
  }
  // Fixed, bounded patterns; no caller-provided regular expressions.
  for (const [kind, regex] of [
    ["private_key_marker", /-----BEGIN (?:[A-Z ]{0,48})PRIVATE KEY-----[\s\S]*?-----END (?:[A-Z ]{0,48})PRIVATE KEY-----/g],
    ["api_key_pattern", /\b(?:sk-(?:proj-)?[A-Za-z0-9_-]{16,256}|(?:AKIA|ASIA)[A-Z0-9]{16}|gh[pousr]_[A-Za-z0-9_]{20,256}|AIza[A-Za-z0-9_-]{35})\b/g],
    ["jwt_pattern", /\beyJ[A-Za-z0-9_-]{8,2048}\.[A-Za-z0-9_-]{8,2048}\.[A-Za-z0-9_-]{8,2048}\b/g],
  ] as const) {
    for (const match of text.matchAll(regex)) add(kind, match.index!, match.index! + match[0].length);
  }
  return findings.sort((a,b) => a.start - b.start || b.end - a.end);
}
function scanSecrets(text: string) {
  const matches = findLikelySecrets(text);
  return { count: matches.length, truncated: matches.length > 100, findings: matches.slice(0,100).map((match) => ({
    type: match.kind, line: text.slice(0,match.start).split("\n").length,
  })), note: "Heuristic only; false positives and missed secret formats are possible." };
}
function redactSecrets(text: string) {
  const matches = findLikelySecrets(text);
  const merged: Array<{start:number;end:number}> = [];
  for (const match of matches) {
    const last = merged.at(-1);
    if (last && match.start <= last.end) last.end = Math.max(last.end, match.end);
    else merged.push({start:match.start,end:match.end});
  }
  let cursor = 0;
  let output = "";
  for (const range of merged) {
    output += text.slice(cursor,range.start) + "[REDACTED]";
    cursor = range.end;
  }
  return { text: output + text.slice(cursor), redacted: merged.length,
    note: "Heuristic only. Review the result; it may still contain unrecognized sensitive material." };
}

function chunkText(text: string, size: number, overlap: number) {
  if (overlap >= size) return fail("overlap must be smaller than size.");
  const points = Array.from(text);
  const step = size - overlap;
  const chunkCount = points.length === 0 ? 0 : 1 + Math.ceil(Math.max(0, points.length - size) / step);
  if (chunkCount > 200) return fail("Chunk parameters would produce too many chunks (maximum 200).", "LIMIT");
  const chunks = [];
  for (let start = 0; start < points.length; start += step) {
    const end = Math.min(start + size, points.length);
    chunks.push({ index: chunks.length, start, end, text: points.slice(start,end).join("") });
    if (end === points.length) break;
  }
  return { chunks, totalCodePoints: points.length, offsetUnit: "unicode-code-points", endExclusive: true };
}

function contextEstimate(text: string, budget?: number, reserved = 0) {
  if (budget !== undefined && reserved > budget) return fail("reserved must not exceed budget.");
  const bytes = sizeInBytes(text);
  const estimatedTokens = Math.ceil(bytes / 4);
  return { utf8Bytes: bytes, estimatedTokens, method: "ceil(UTF-8 bytes / 4), heuristic only",
    ...(budget === undefined ? {} : { budget, reserved, estimatedRemaining: budget - reserved - estimatedTokens, estimatedFits: estimatedTokens + reserved <= budget }) };
}

function inspectUrl(raw: string) {
  const url = new URL(raw);
  if (!["http:","https:"].includes(url.protocol)) return fail("Only HTTP(S) URLs are supported.");
  return { protocol: url.protocol, hostname: url.hostname, port: url.port, origin: url.origin,
    pathname: url.pathname, queryKeys: Array.from(new Set(url.searchParams.keys())),
    hasFragment: Boolean(url.hash), hasCredentials: Boolean(url.username || url.password), note: "Credentials, query values and fragment intentionally omitted; no network request made." };
}
function timestamp(valueText: string, unit: string) {
  let millis: number;
  if (unit === "iso") {
    // Require timezone, full date and time; reject rollover such as Feb 31.
    const parts = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.exec(valueText);
    if (!parts) return fail("Provide a complete explicitly zoned ISO timestamp.");
    const [, year, month, day, hour, minute, second] = parts.map(Number);
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const maxDay = [31, leap ? 29 : 28,31,30,31,30,31,31,30,31,30,31][month - 1];
    if (!maxDay || day < 1 || day > maxDay || hour > 23 || minute > 59 || second > 59) return fail("Invalid date or time fields.");
    millis = Date.parse(valueText);
  } else {
    const parts = /^(-?)(\d+)(?:\.(\d{1,3}))?$/.exec(valueText);
    if (!parts) return fail("Provide a numeric Unix timestamp.");
    const [, sign, whole, fraction = ""] = parts;
    if (unit === "milliseconds" && /[1-9]/.test(fraction)) return fail("Milliseconds must be whole numbers.");
    // Parse decimal seconds exactly before converting to a bounded JS number.
    // Multiplication of binary floats (e.g. 1.001 * 1000) can reject valid input.
    const magnitude = unit === "seconds"
      ? BigInt(whole) * 1000n + BigInt(fraction.padEnd(3,"0"))
      : BigInt(whole);
    if (magnitude > 8_640_000_000_000_000n) return fail("Timestamp is out of supported range.");
    millis = Number(sign === "-" ? -magnitude : magnitude);
  }
  if (!Number.isSafeInteger(millis) || Math.abs(millis) > 8.64e15) return fail("Timestamp is out of supported range.");
  return { iso: new Date(millis).toISOString(), milliseconds: millis, seconds: millis / 1000 };
}

const operations: Record<string, Handler> = {
  json_format: (a) => value(JSON.stringify(parseJson(s(a,"text")), null, typeof a.indent === "number" ? a.indent : 2)),
  json_validate: (a) => {
    try { const data = parseJson(s(a,"text")); return { valid: true, type: jsonType(data), nodes: boundJson(data) }; }
    catch (error) { if (error instanceof ToolFailure && error.code === "INVALID_INPUT") return { valid: false, error: error.message === DUPLICATE_JSON_KEY_MESSAGE ? error.message : "Invalid JSON syntax or unsupported numeric precision/range." }; throw error; }
  },
  json_path: (a) => { const data = evaluateJsonPath(parseJson(s(a,"text")), s(a,"path")); return data === undefined ? { found: false } : { found: true, value: data }; },
  json_structural_diff: (a) => structuralDiff(parseJson(s(a,"before")),parseJson(s(a,"after"))),
  json_to_typescript: (a) => value(jsonToTypeScript(parseJson(s(a,"text")))),
  schema_infer: (a) => ({ schema: inferSchema(parseJson(s(a,"text"))), note: "Inferred from one observed sample; heterogeneous arrays are unconstrained." }),
  schema_validate: (a) => validateSchema(parseJson(s(a,"text")),parseJson(s(a,"schema"))),
  yaml_to_json: (a) => yamlToJson(s(a,"text")),
  json_to_yaml: (a) => value(stringify(parseJson(s(a,"text")), { aliasDuplicateObjects:false })),
  csv_to_json: (a) => csvToJson(s(a,"text")),
  json_to_csv: (a) => jsonToCsv(s(a,"text")),
  base64_encode: (a) => value(encodeBase64(s(a,"text"))),
  base64_decode: (a) => value(decodeBase64Text(s(a,"text"))),
  hex_encode: (a) => value(encodeHex(s(a,"text"))),
  hex_decode: (a) => value(decodeHexText(s(a,"text"))),
  url_encode: (a) => value(encodeURIComponent(s(a,"text"))),
  url_decode: (a) => value(decodeURIComponent(s(a,"text"))),
  hash_text: (a) => ({ algorithm: a.algorithm, digest: createHash(s(a,"algorithm")).update(s(a,"text"),"utf8").digest("hex") }),
  text_stats: (a) => { const text = s(a,"text"); return { graphemes:countGraphemes(text), codePoints:Array.from(text).length, utf8Bytes:sizeInBytes(text), words:countWords(text), lines:text ? text.split(/\r?\n/).length : 0 }; },
  text_lines: (a) => { const lines = s(a,"text").split(/\r?\n/); return value((a.operation === "deduplicate" ? [...new Set(lines)]
    : a.operation === "trim" ? lines.map((line) => line.trim()) : lines.sort((x,y) => (x < y ? -1 : x > y ? 1 : 0) * (a.operation === "sort-desc" ? -1 : 1))).join("\n")); },
  text_diff: (a) => { if ([s(a,"before"),s(a,"after")].some((item) => item.split("\n").length > 400)) return fail("Line diff accepts at most 400 lines per input.","LIMIT"); return { lines:diffLines(s(a,"before"),s(a,"after")) }; },
  chunk_text: (a) => chunkText(s(a,"text"),n(a,"size"),n(a,"overlap")),
  context_estimate: (a) => contextEstimate(s(a,"text"),a.budget as number|undefined,a.reserved as number|undefined),
  secret_scan: (a) => scanSecrets(s(a,"text")),
  secret_redact: (a) => redactSecrets(s(a,"text")),
  url_parse: (a) => inspectUrl(s(a,"url")),
  timestamp_convert: (a) => timestamp(s(a,"value"),s(a,"unit")),
  number_base_convert: (a) => { const parsed = parseBigIntInBase(s(a,"value"),n(a,"from")); if (parsed === null) return fail("Invalid digits for the requested base."); return { value:formatBigIntInBase(parsed,n(a,"to")) }; },
  cron_validate: (a) => { const result = parseCron(s(a,"expression")); return result.error ? { valid:false, error:"Invalid five-field cron expression." } : { valid:true, expression:result.expression, description:result.description }; },
  ip_parse: (a) => { const parsed = parseIp(s(a,"value")); return parsed ? { valid:true, version:parsed.version, normalized:parsed.normalized, classification:classifyIp(parsed) } : { valid:false }; },
  cidr_inspect: (a) => { const parsed = parseCidr(s(a,"value")); if (!parsed) return fail("Invalid CIDR block."); const result = getSubnet(parsed.ip,parsed.prefix); if (!result) return fail("Invalid CIDR prefix."); return { ...result, totalAddresses:String(result.totalAddresses), usableAddresses:String(result.usableAddresses) }; },
  mac_format: (a) => { const formatted = formatMacAddress(s(a,"value")); if (!formatted) return fail("Invalid MAC address."); return formatted; },
  roman_convert: (a) => { const result = convertRomanInput(s(a,"value")); if (result.error || !result.value) return fail("Invalid Roman numeral or integer."); return { value:result.value }; },
  slug_generate: (a) => ({ slug:s(a,"text").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"") }),
  percentage_calculate: (a) => ({ result:(n(a,"percent") / 100) * n(a,"value") }),
  search_catalog: (a) => searchCatalog(s(a,"query"),a.kind as CatalogKind|undefined,a.limit as number|undefined,a.offset as number|undefined),
  read_catalog_item: (a) => { const item = readCatalog(s(a,"uri")); if (!item) return fail("Unknown AIToolbox catalog URI.","NOT_FOUND"); return item; },
};
const definitions = new Map(agentCapabilities.map((item) => [item.name,item]));
if (Object.keys(operations).length !== definitions.size || Object.keys(operations).some((name) => !definitions.has(name))) {
  throw new Error("MCP operation registry does not match capability manifest");
}

export type ToolResult = { ok: true; data: unknown } | { ok: false; error: { code:string; message:string } };
export function callOperation(name: string, args: unknown): ToolResult {
  const definition = definitions.get(name);
  if (!definition || !has(operations,name)) return { ok:false,error:{code:"NOT_FOUND",message:"Unknown AIToolbox tool."} };
  try {
    const data = operations[name](validateArguments(definition,args));
    const result: ToolResult = { ok:true,data };
    if (sizeInBytes(JSON.stringify(result)) > MAX_TOOL_RESULT_BYTES) return fail("Result exceeds output size limit; narrow the input.", "LIMIT");
    return result;
  } catch (error) {
    // No exception stack, raw parser error, or raw user input goes to logs
    // or errors. Parser diagnostics can contain fragments of secrets.
    return { ok:false,error:error instanceof ToolFailure
      ? {code:error.code,message:error.message} : {code:"INVALID_INPUT",message:"Operation failed; check the input format and limits."} };
  }
}
