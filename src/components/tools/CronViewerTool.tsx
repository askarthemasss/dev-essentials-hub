import { useState } from "react";
import { Input } from "@/components/ui/input";
import { parseCron } from "@/lib/cron";

const CronViewerTool = () => {
  const [cron, setCron] = useState("*/5 * * * *");
  const result = parseCron(cron);

  return (
    <div className="space-y-4 max-w-md">
      <Input value={cron} onChange={(e) => setCron(e.target.value)} aria-label="Cron expression" aria-invalid={Boolean(result.error)} placeholder="* * * * *" className="font-mono bg-secondary border-border text-center text-lg" />
      <div className="grid grid-cols-5 gap-1 text-center text-xs text-muted-foreground font-mono">{["min","hour","day","month","weekday"].map(l => <span key={l}>{l}</span>)}</div>
      {result.error ? (
        <p role="alert" className="text-sm text-danger">{result.error}</p>
      ) : (
        <div aria-live="polite" className="rounded bg-secondary p-3 font-mono text-sm break-words">{result.description}</div>
      )}
      <p className="text-xs text-muted-foreground">Five-field cron. Supports lists, ranges, steps and three-letter month/weekday names. When both day fields are restricted, either may match; otherwise both must match (including stepped wildcards). Scheduler-specific extensions are unsupported.</p>
    </div>
  );
};
export default CronViewerTool;
