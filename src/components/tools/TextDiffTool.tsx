import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { DiffLimitError, diffLines, type DiffLine } from "@/lib/textDiff";

const PAGE_SIZE = 200;

const TextDiffTool = () => {
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [changesOnly, setChangesOnly] = useState(false);
  const [page, setPage] = useState(0);
  const { diff, error } = useMemo((): { diff: DiffLine[]; error: string } => {
    try {
      return { diff: diffLines(a, b), error: "" };
    } catch (caught) {
      if (!(caught instanceof DiffLimitError)) throw caught;
      return { diff: [], error: caught.message };
    }
  }, [a, b]);
  const visibleLines = useMemo(() => changesOnly ? diff.filter((line) => line.type !== "same") : diff, [diff, changesOnly]);
  const pageCount = Math.max(1, Math.ceil(visibleLines.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const offset = currentPage * PAGE_SIZE;
  const pageLines = visibleLines.slice(offset, offset + PAGE_SIZE);

  return (
    <div className="space-y-4">
      <div className="grid md:grid-cols-2 gap-4">
        <div><span className="text-xs text-muted-foreground font-mono">Original</span><Textarea value={a} onChange={(e) => { setA(e.target.value); setPage(0); }} aria-label="Original text" className="min-h-[200px] font-mono text-sm bg-secondary border-border" /></div>
        <div><span className="text-xs text-muted-foreground font-mono">Modified</span><Textarea value={b} onChange={(e) => { setB(e.target.value); setPage(0); }} aria-label="Modified text" className="min-h-[200px] font-mono text-sm bg-secondary border-border" /></div>
      </div>
      {error ? (
        <p role="alert" className="rounded border border-border bg-secondary p-3 text-sm text-danger">{error}</p>
      ) : (
        <div className="space-y-2">
          <label className="touch-target flex items-center gap-2 text-sm">
            <input type="checkbox" checked={changesOnly} onChange={(e) => { setChangesOnly(e.target.checked); setPage(0); }} />
            Show changes only
          </label>
          {visibleLines.length === 0 ? (
            <p className="rounded bg-secondary p-3 text-sm text-muted-foreground">No changes.</p>
          ) : (
            <div role="region" aria-label="Comparison results" className="rounded bg-secondary p-3 font-mono text-sm space-y-1">
              {pageLines.map((line, i) => (
                <div key={offset + i} className={line.type === "same" ? "text-muted-foreground" : line.type === "add" ? "text-success" : "text-danger"}>
                  {line.type === "same" ? `  ${line.text}` : line.type === "add" ? `+ ${line.text}` : `- ${line.text}`}
                </div>
              ))}
            </div>
          )}
          {pageCount > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Previous</Button>
              <span role="status" className="text-xs text-muted-foreground">Showing {offset + 1}–{offset + pageLines.length} of {visibleLines.length} lines</span>
              <Button variant="outline" size="sm" disabled={currentPage + 1 >= pageCount} onClick={() => setPage(currentPage + 1)}>Next</Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
export default TextDiffTool;
