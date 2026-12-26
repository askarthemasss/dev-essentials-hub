import { parseSafeJson } from "@/lib/safeJson";
import { inferSchema } from "@/lib/jsonTools";
import { ToolFailure } from "@/lib/structuredData";
import { useId, useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import CopyButton from "@/components/CopyButton";

const JsonSchemaTool = () => {
  const inputId = useId();
  const outputId = useId();
  const errorId = useId();
  const [input, setInput] = useState(
    '{\n  "name": "John",\n  "age": 30,\n  "active": true,\n  "tags": ["dev", "js"]\n}',
  );
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");

  const generate = () => {
    try {
      const parsed = parseSafeJson(input);
      const schema = { $schema: "https://json-schema.org/draft/2020-12/schema", ...inferSchema(parsed) };
      setOutput(JSON.stringify(schema, null, 2));
      setError("");
    } catch (caught) {
      setOutput("");
      setError(
        caught instanceof ToolFailure ? caught.message : `Invalid JSON: ${
          caught instanceof Error ? caught.message : "the document could not be parsed"
        }. Check quotes, commas and brackets.`,
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor={inputId} className="block text-sm font-medium text-foreground">
          JSON input
        </label>
        <Textarea
          id={inputId}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          rows={8}
          className="border-border bg-secondary font-mono text-sm"
          placeholder="Paste JSON here…"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
        />
        {error && (
          <p id={errorId} role="alert" className="font-mono text-xs text-danger">
            {error}
          </p>
        )}
      </div>
      <Button onClick={generate}>Generate schema</Button>
      <p className="text-xs text-muted-foreground">
        Inferred from the supplied sample. Mixed arrays keep their item schema unconstrained.
      </p>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={outputId} className="text-sm font-medium text-foreground">
            JSON Schema
          </label>
          <CopyButton value={output} label="Copy JSON schema" showLabel className="h-9 text-xs" />
        </div>
        <Textarea
          id={outputId}
          value={output}
          readOnly
          rows={12}
          placeholder="Generated schema appears here…"
          className="border-border bg-secondary font-mono text-sm"
        />
      </div>
    </div>
  );
};

export default JsonSchemaTool;
