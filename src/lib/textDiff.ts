export type DiffLine =
  | { type: "same"; text: string }
  | { type: "add"; text: string }
  | { type: "remove"; text: string };

export class DiffLimitError extends Error {}
const MAX_LINES = 5_000;
const MAX_INPUT_CHARACTERS = 1_000_000;
const MAX_LCS_CELLS = 1_000_000;

/**
 * Line diff based on the longest common subsequence. Remove the common prefix
 * and suffix before allocating the matrix so a small edit in a large file
 * does not consume quadratic time and memory. Bound the worst-case work.
 */
export function diffLines(original: string, modified: string): DiffLine[] {
  if (original.length > MAX_INPUT_CHARACTERS || modified.length > MAX_INPUT_CHARACTERS) {
    throw new DiffLimitError("Text diff supports up to 1,000,000 characters per input.");
  }
  const before = original.split("\n");
  const after = modified.split("\n");
  if (before.length > MAX_LINES || after.length > MAX_LINES) {
    throw new DiffLimitError("Text diff supports up to 5,000 lines per input. Compare a smaller section.");
  }

  let prefix = 0;
  while (prefix < before.length && prefix < after.length && before[prefix] === after[prefix]) prefix++;
  let suffix = 0;
  while (suffix < before.length - prefix && suffix < after.length - prefix &&
    before[before.length - 1 - suffix] === after[after.length - 1 - suffix]) suffix++;

  const rows = before.length - prefix - suffix;
  const columns = after.length - prefix - suffix;
  const result: DiffLine[] = before.slice(0, prefix).map((text) => ({ type: "same", text }));

  // Pure insertions or removals do not need a dynamic-programming table.
  if (!rows || !columns) {
    for (let i = 0; i < rows; i++) result.push({ type: "remove", text: before[prefix + i] });
    for (let j = 0; j < columns; j++) result.push({ type: "add", text: after[prefix + j] });
  } else {
    const stride = columns + 1;
    const cells = (rows + 1) * stride;
    if (cells > MAX_LCS_CELLS) {
      throw new DiffLimitError("These texts have too many differing lines to compare safely. Compare a smaller section.");
    }
    // Each cell is at most MAX_LINES. Flat typed-array storage is bounded.
    const lengths = new Uint16Array(cells);
    for (let row = rows - 1; row >= 0; row--) {
      for (let column = columns - 1; column >= 0; column--) {
        const i = row * stride + column;
        lengths[i] = before[prefix + row] === after[prefix + column]
          ? lengths[i + stride + 1] + 1
          : Math.max(lengths[i + stride], lengths[i + 1]);
      }
    }

    let row = 0;
    let column = 0;
    while (row < rows && column < columns) {
      if (before[prefix + row] === after[prefix + column]) {
        result.push({ type: "same", text: before[prefix + row] });
        row++;
        column++;
      } else {
        const i = row * stride + column;
        if (lengths[i + stride] >= lengths[i + 1]) {
          result.push({ type: "remove", text: before[prefix + row++] });
        } else {
          result.push({ type: "add", text: after[prefix + column++] });
        }
      }
    }
    while (row < rows) result.push({ type: "remove", text: before[prefix + row++] });
    while (column < columns) result.push({ type: "add", text: after[prefix + column++] });
  }
  for (let i = before.length - suffix; i < before.length; i++) {
    result.push({ type: "same", text: before[i] });
  }
  return result;
}
