import { useState } from "react";
import { Input } from "@/components/ui/input";
import { parseCron } from "@/lib/cron";

const fields = ["minute","hour","day","month","weekday"] as const;
const CronGeneratorTool = () => {
  const [parts, setParts] = useState(["*","*","*","*","*"]);
  const update = (i: number, v: string) => { const n = [...parts]; n[i] = v; setParts(n); };
  const result = parts.some((part) => !part.trim() || /\s/.test(part.trim()))
    ? { expression: "", description: "", error: "Enter exactly one cron field in each input." }
    : parseCron(parts.map((part) => part.trim()).join(" "));
  return (
    <div className="space-y-4 max-w-lg">
      <div className="grid grid-cols-5 gap-2">
        {fields.map((f, i) => (
          <div key={f}>
            <span className="text-xs text-muted-foreground font-mono capitalize">{f}</span>
            <Input value={parts[i]} onChange={(e) => update(i, e.target.value)} aria-label={`${f} field`} className="font-mono bg-secondary border-border text-center" />
          </div>
        ))}
      </div>
      {result.error ? (
        <p role="alert" className="text-sm text-danger">{result.error}</p>
      ) : (
        <div aria-live="polite" className="space-y-2">
          <div className="rounded bg-secondary p-3 font-mono text-lg text-center break-words">{result.expression}</div>
          <p className="text-sm text-muted-foreground">{result.description}</p>
        </div>
      )}
    </div>
  );
};
export default CronGeneratorTool;
