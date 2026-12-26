// JavaScript numbers are finite IEEE-754 doubles. Don't silently round an
// identifier or a decimal whose serialized magnitude differs from its source.
export const UNSAFE_NUMBER_MESSAGE =
  "Number exceeds supported precision or range; use a quoted string for exact values.";

function canonicalDecimal(literal: string): string | null {
  const match = /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d+))?$/.exec(literal);
  if (!match) return null;
  const [, sign, whole = "", fraction = "", leadingFraction = "", exponent = "0"] = match;
  const fractional = fraction || leadingFraction;
  const raw = (whole + fractional).replace(/^0+/, "");
  if (!raw) return "0";
  const digits = raw.replace(/0+$/, "");
  const exponentDigits = exponent.replace(/^[+-]?0*/, "");
  // A finite, nonzero double cannot have an enormous decimal exponent.
  if (exponentDigits.length > 8) return null;
  const power = Number(exponent) - fractional.length + raw.length - digits.length;
  return (sign === "-" ? "-" : "") + digits + "e" + power;
}

export function assertSafeNumericLiteral(literal: string, value: number): void {
  if (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value))) {
    throw new RangeError(UNSAFE_NUMBER_MESSAGE);
  }
  const original = canonicalDecimal(literal);
  if (original === null || original !== canonicalDecimal(String(value))) {
    throw new RangeError(UNSAFE_NUMBER_MESSAGE);
  }
}

/** Parse valid JSON but reject numeric literals before any caller can use a
 * rounded result. Tokens inside strings (including escaped quotes) are skipped. */
export function parseSafeJson(text: string): unknown {
  const value: unknown = JSON.parse(text);
  for (const token of text.matchAll(/"(?:\\[\s\S]|[^"\\])*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/g)) {
    if (token[0][0] !== '"') assertSafeNumericLiteral(token[0], Number(token[0]));
  }
  return value;
}
