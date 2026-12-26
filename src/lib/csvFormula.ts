// Papa's default pattern has a dot/star that stops at newlines. Recognize
// formula starters independently of the rest of a multiline field, including
// leading whitespace/control characters and full-width spreadsheet markers.
export const CSV_FORMULA_START = /^[\t\r\n]|^\s*[=+\-@＝＋－＠]/u;
