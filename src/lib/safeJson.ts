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

export const DUPLICATE_JSON_KEY_MESSAGE =
  "Duplicate JSON object member name; use unique keys.";

/** Parse valid JSON but reject ambiguous duplicate members and unsafe numeric
 * literals before any caller can use a collapsed or rounded result. Syntax
 * validation is delegated to JSON.parse; the token pass is iterative so even
 * nested arrays and objects retain their separate key scopes. */
export function parseSafeJson(text: string): unknown {
  const value: unknown = JSON.parse(text);
  const scopes: Array<Set<string> | null> = [];
  const memberSeparator = /[ \t\r\n]*:/y;
  // Match entire strings before structural and numeric tokens so braces,
  // digits and escaped quotes inside a string cannot affect the scan.
  for (const token of text.matchAll(/"(?:\\[\s\S]|[^"\\])*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|[{}\[\]]/g)) {
    const literal = token[0];
    if (literal === "{") scopes.push(new Set());
    else if (literal === "[") scopes.push(null);
    else if (literal === "}" || literal === "]") scopes.pop();
    else if (literal[0] === '"') {
      const scope = scopes.at(-1);
      if (!scope) continue;
      // Given valid JSON, a string immediately followed by a colon is
      // necessarily an object member name (not a string-valued property).
      memberSeparator.lastIndex = token.index! + literal.length;
      if (!memberSeparator.test(text)) continue;
      const key = JSON.parse(literal) as string;
      if (scope.has(key)) throw new SyntaxError(DUPLICATE_JSON_KEY_MESSAGE);
      scope.add(key);
    } else assertSafeNumericLiteral(literal, Number(literal));
  }
  return value;
}
