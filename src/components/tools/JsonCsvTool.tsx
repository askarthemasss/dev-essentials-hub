import { parseSafeJson } from "@/lib/safeJson";
import { useId, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import Papa from "papaparse";
import DualPane from "./DualPane";
import { Button } from "@/components/ui/button";
import { isConversionResult } from "@/lib/conversion";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const JsonCsvTool = () => {
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<"toCsv" | "toJson">("toCsv");
  const safeExportId = useId();
  const [safeExport, setSafeExport] = useState(true);

  const { output, error } = (() => {
    if (!input.trim()) return { output: "", error: "" };
    try {
      if (mode === "toCsv") {
        const parsed: unknown = parseSafeJson(input);
        if (!Array.isArray(parsed) || parsed.length === 0 || !parsed.every(isRecord)) {
          return { output: "", error: "JSON input must be a non-empty array of objects." };
        }
        const columns = [...new Set(parsed.flatMap((row) => Object.keys(row)))];
        if (!columns.length) {
          return { output: "", error: "JSON input must contain at least one object key." };
        }
        if (parsed.some((row) => Object.values(row).some((value) =>
          value !== null && typeof value === "object"))) {
          return { output: "", error: "CSV supports scalar cell values only. Flatten nested objects and arrays before converting." };
        }
        const data = parsed.map((row) => columns.map((key) =>
          Object.prototype.hasOwnProperty.call(row, key) && row[key] != null ? String(row[key]) : ""));
        return { output: Papa.unparse({ fields: columns, data }, { quotes: (value) => value === "", escapeFormulae: safeExport }), error: "" };
      }

      const csv = input.replace(/\r?\n$/, "");
      const parseOptions = { header: true, skipEmptyLines: false } as const;
      let parsed = Papa.parse<Record<string, string>>(csv, parseOptions);
      // Papa cannot auto-detect a delimiter when the CSV has only one
      // column. Treat it as comma-separated instead of rejecting valid rows.
      if (parsed.errors.some((error) => error.code === "UndetectableDelimiter")) {
        parsed = Papa.parse<Record<string, string>>(csv, { ...parseOptions, delimiter: "," });
      }
      if (parsed.errors.length > 0) {
        return { output: "", error: `Invalid CSV: ${parsed.errors[0].message}. Check delimiters and quoted fields.` };
      }
      return { output: JSON.stringify(parsed.data, null, 2), error: "" };
    } catch (caught) {
      return {
        output: "",
        error: `Invalid JSON: ${
          caught instanceof Error ? caught.message : "the document could not be parsed"
        }. Check quotes, commas and brackets.`,
      };
    }
  })();

  const switchMode = (nextMode: "toCsv" | "toJson") => {
    if (nextMode === mode) return;
    if (isConversionResult(output)) setInput(output);
    setMode(nextMode);
  };

  return (
    <div className="space-y-3">
    <DualPane
      input={input}
      output={output}
      error={error || undefined}
      onInputChange={setInput}
      inputLabel={mode === "toCsv" ? "JSON" : "CSV"}
      outputLabel={mode === "toCsv" ? "CSV" : "JSON"}
      inputPlaceholder={mode === "toCsv" ? "Paste a JSON array here…" : "Paste CSV here…"}
      actions={
        <>
          <Button size="sm" variant={mode === "toCsv" ? "default" : "secondary"} onClick={() => switchMode("toCsv")}>
            JSON → CSV
          </Button>
          <Button size="sm" variant={mode === "toJson" ? "default" : "secondary"} onClick={() => switchMode("toJson")}>
            CSV → JSON
          </Button>
        </>
      }
    />
    {mode === "toCsv" && (
      <div className="space-y-1">
        <label htmlFor={safeExportId} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-foreground">
          <Checkbox id={safeExportId} checked={safeExport} onCheckedChange={(checked) => setSafeExport(checked === true)} />
          Spreadsheet-safe export
        </label>
        <p className="text-xs text-muted-foreground" aria-live="polite">{safeExport
          ? "Formula-like headers and cells are prefixed with an apostrophe. This changes those strings on round-trip."
          : "Raw CSV preserves text exactly but spreadsheet applications may run formula-like cells. Only use raw mode for trusted data."}</p>
      </div>
    )}
    <p className="text-xs text-muted-foreground">CSV contains text cells only. All object keys are converted in first-seen order; missing keys, null and empty values become blank cells. Numbers and booleans are returned as strings when converting back to JSON.</p>
    </div>
  );
};

export default JsonCsvTool;
