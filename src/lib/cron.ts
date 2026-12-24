const MONTH_NAMES = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
const WEEKDAY_NAMES = ["SUN","MON","TUE","WED","THU","FRI","SAT"];

const FIELDS = [
  { name: "minute", min: 0, max: 59 },
  { name: "hour", min: 0, max: 23 },
  { name: "day of month", min: 1, max: 31 },
  { name: "month", min: 1, max: 12, names: MONTH_NAMES },
  { name: "weekday", min: 0, max: 7, names: WEEKDAY_NAMES },
] as const;

type Field = (typeof FIELDS)[number];
type ParsedField = { source: string; values: number[]; wildcard: boolean };

function parseValue(source: string, field: Field): number {
  const names = "names" in field ? field.names : undefined;
  const namedIndex = names?.indexOf(source.toUpperCase()) ?? -1;
  const value = namedIndex >= 0 ? namedIndex + field.min : /^\d+$/.test(source) ? Number(source) : NaN;
  if (!Number.isInteger(value) || value < field.min || value > field.max) {
    throw new Error(`Invalid ${field.name}: "${source}" (expected ${field.min}–${field.max}).`);
  }
  return value;
}

function parseField(source: string, field: Field): ParsedField {
  const values = new Set<number>();
  for (const item of source.split(",")) {
    const [range, rawStep, ...extra] = item.split("/");
    if (!range || extra.length || (rawStep !== undefined && !/^\d+$/.test(rawStep))) {
      throw new Error(`Invalid ${field.name} list or step: "${item}".`);
    }
    const step = rawStep === undefined ? 1 : Number(rawStep);
    if (!Number.isSafeInteger(step) || step <= 0) {
      throw new Error(`Invalid ${field.name} step: use a positive integer.`);
    }
    const bounds = range.split("-");
    let first: number;
    let last: number;
    if (range === "*") {
      first = field.min;
      last = field.max;
    } else if (bounds.length === 2) {
      first = parseValue(bounds[0], field);
      last = parseValue(bounds[1], field);
      if (first > last) throw new Error(`Invalid ${field.name} range: start exceeds end.`);
    } else {
      if (bounds.length !== 1 || rawStep !== undefined) {
        throw new Error(`Invalid ${field.name}: use steps after * or a range.`);
      }
      first = last = parseValue(range, field);
    }
    for (let value = first; value <= last; value += step) {
      values.add(field.name === "weekday" && value === 7 ? 0 : value);
    }
  }
  return { source, values: [...values].sort((a, b) => a - b), wildcard: source.startsWith("*") };
}

export type CronResult = { expression: string; description: string; error: "" } |
  { expression: ""; description: ""; error: string };

/** Five-field Vixie/POSIX-style cron; allows names, numeric lists, ranges and steps.
 *  A weekday of 0 or 7 means Sunday. No seconds, macros, L/W/#/? or wrapping ranges. */
export function parseCron(expression: string): CronResult {
  try {
    const fields = expression.trim().split(/\s+/);
    if (fields.length !== FIELDS.length || fields.some((field) => !field)) {
      throw new Error("Invalid cron: exactly five fields are required (minute, hour, day, month, weekday).");
    }
    const [minute, hour, dom, month, dow] = FIELDS.map((field, i) => parseField(fields[i], field));
    const orDays = !dom.wildcard && !dow.wildcard;
    // February 29 is possible in leap years; a day/month pair like February 31 never is.
    const maxDays = [31,29,31,30,31,30,31,31,30,31,30,31];
    if (!orDays && !month.values.some((value) => dom.values.some((day) => day <= maxDays[value - 1]))) {
      throw new Error("Invalid cron: the selected day of month never occurs in the selected months.");
    }

    const list = (field: ParsedField, full: number, map = (v: number) => String(v)) =>
      field.values.length === full ? "every" : field.values.map(map).join(", ");
    const formatClock = (v: number) => String(v).padStart(2, "0");
    const minuteText = minute.source.startsWith("*/") && !minute.source.includes(",") ? `every ${minute.source.slice(2)} minutes (${minute.values.map(formatClock).join(", ")})` : list(minute, 60, formatClock);
    const hourText = list(hour, 24, formatClock);
    const monthText = list(month, 12, (v) => MONTH_NAMES[v - 1]);
    const domText = list(dom, 31);
    const dowText = list(dow, 7, (v) => WEEKDAY_NAMES[v]);
    const dayDescription = orDays
      ? `Day of month: ${domText}; OR weekday: ${dowText}`
      : `Day of month: ${domText}; AND weekday: ${dowText}`;

    return {
      expression: fields.join(" "),
      description: `Minute: ${minuteText}; Hour: ${hourText}; Month: ${monthText}; ${dayDescription}. Times use the scheduler’s timezone.`,
      error: "",
    };
  } catch (error) {
    return { expression: "", description: "", error: error instanceof Error ? error.message : "Invalid cron expression." };
  }
}
