import Papa from "papaparse";

/** Parse header as a row, before Papa can rename duplicate headers. */
export function parseCsvRecords(text: string): { columns: string[]; rows: Record<string, string>[] } {
  const csv = text.replace(/(?:\r\n|\n|\r)$/, "");
  const settings = { header: false, skipEmptyLines: false } as const;
  let parsed = Papa.parse<string[]>(csv, settings);
  if (parsed.errors.some((error) => error.code === "UndetectableDelimiter")) {
    parsed = Papa.parse<string[]>(csv, { ...settings, delimiter: "," });
  }
  if (parsed.errors.length) throw new Error("CSV parse failed. Check delimiters and quoted fields.");
  const [columns, ...rows] = parsed.data;
  if (!columns?.length || columns.some((column) => !column.trim()) || new Set(columns).size !== columns.length) {
    throw new Error("CSV requires unique, nonempty headers.");
  }
  if (rows.some((row) => row.length !== columns.length)) {
    throw new Error("CSV requires rectangular rows with the same number of cells as headers.");
  }
  return { columns, rows: rows.map((row) => Object.fromEntries(columns.map((column,index) => [column,row[index]]))) };
}
