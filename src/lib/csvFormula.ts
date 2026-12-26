// Papa's default pattern has a dot/star that stops at newlines. Recognize
// formula starters independently of the rest of a multiline field, including
// leading whitespace/control characters and full-width spreadsheet markers.
export const CSV_FORMULA_START = /^[\t\r\n]|^\s*[=+\-@＝＋－＠]/u;

/** Escape changes header text; refuse a collision rather than silently create
 * ambiguous columns for a later CSV importer. */
export function hasSpreadsheetHeaderCollision(columns: readonly string[]): boolean {
  const escaped = columns.map((name) => CSV_FORMULA_START.test(name) ? "'" + name : name);
  return new Set(escaped).size !== escaped.length;
}
