import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ExternalLink, KeyRound, MessagesSquare } from "lucide-react";
import Breadcrumbs from "@/components/Breadcrumbs";
import CopyButton from "@/components/CopyButton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { socialEndpoints, socialToolDocs } from "@/data/social";
import { useSEO } from "@/hooks/useSEO";
import {
  FREE_LIMITS,
  SOCIAL_ENDPOINTS,
  socialError,
  validateSocialRequest,
  type SocialPlatform,
  type SocialRateLimitError,
  type SocialResponse,
  type SocialToolName,
} from "@/lib/social";

import { SocialResults } from "@/components/SocialResults";

const KEY_STORAGE = "aitoolbox-monid-key";
const LOCAL_SETUP = "npm ci\nnpm run build\n# Set MONID_API_KEY in your terminal environment, then:\nnpm run social:local";
type Usage = {lastHour:number;todayUtc:number;perHour:number;perDay:number};
const inputClass =
  "h-11 w-full min-w-0 rounded-md border border-border bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function formatCountdown(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

/** Popup shown on HTTP 429 / local free-limit block, with live reset countdown. */
const RateLimitPopup = ({
  error,
  onClose,
}: {
  error: SocialRateLimitError["error"] | null;
  onClose: () => void;
}) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!error) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [error]);
  const remaining = error?.resetAt
    ? Math.max(0, Math.ceil((new Date(error.resetAt).getTime() - now) / 1000))
    : 0;
  return (
    <AlertDialog open={!!error} onOpenChange={(open) => { if (!open) onClose(); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
            Rate limit reached
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-2 text-sm leading-relaxed">
              <p>{error?.message}</p>
              <p>
                Limit hit:{" "}
                <span className="font-mono text-foreground">
                  {error?.limit === "unknown" ? "free-tier limit" : `${error?.limit} free calls`}
                </span>
                {error?.resetAt ? <>
                  . Retry at <span className="font-mono text-foreground">{new Date(error.resetAt).toUTCString()}</span>
                  {" "}— retry in <span className="font-mono text-foreground">{formatCountdown(remaining)}</span>.
                </> : ". No exact reset time was supplied."}
              </p>
              {error?.cachedResultsAvailable ? (
                <p>Cached results for this exact request are still shown below, so you can keep working.</p>
              ) : null}
              <p>{error?.guidance}</p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction>Got it</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

const Social = () => {
  useSEO(
    "Social Data — Reddit, TikTok, YouTube — AIToolbox",
    "Search Reddit, TikTok and YouTube, read comments and transcripts, and check creator profiles through Monid's Free Social API: 17 free endpoints, 50 calls/hour, 200/day, plus MCP tools for your agent.",
    "/social",
  );

  const [local, setLocal] = useState(false);
  const [keyConfigured, setKeyConfigured] = useState(false);
  const [tool, setTool] = useState<SocialToolName>("social_search");
  const [platform, setPlatform] = useState<SocialPlatform>("youtube");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SocialResponse | null>(null);
  const [rateLimit, setRateLimit] = useState<SocialRateLimitError["error"] | null>(null);
  const [usage, setUsage] = useState<Usage | null>(null);
  const platforms = useMemo(
    () => (tool === "social_transcript" ? ["tiktok", "youtube"] : ["reddit", "tiktok", "youtube"]) as SocialPlatform[],
    [tool],
  );
  const canLimit = tool === "social_search" || tool === "social_comments";

  useEffect(() => {
    // Remove obsolete preview-era credential storage; never read or transmit it.
    try { window.localStorage.removeItem(KEY_STORAGE); } catch { /* storage is optional */ }
    if (!["127.0.0.1","localhost"].includes(window.location.hostname)) return;
    const controller = new AbortController();
    void fetch("/api/social/status",{signal:controller.signal,cache:"no-store"})
      .then(async res=>res.ok?res.json():null)
      .then(status=>{if(status?.local===true){setLocal(true);setKeyConfigured(status.keyConfigured===true);setUsage(status.usage);}})
      .catch(()=>{});
    return ()=>controller.abort();
  },[]);
  const changeTool=(next:SocialToolName)=>{
    setTool(next);setQuery("");setLimit("");setResult(null);
    if(next==="social_transcript"&&platform==="reddit")setPlatform("youtube");
  };
  const args={platform,query:query.trim(),...(canLimit&&limit?{limit:Number(limit)}:{})};
  const run = async () => {
    if (!local || busy) return;
    setResult(null);
    const request=validateSocialRequest(tool,args);
    if("ok" in request){setResult(request);return;}
    setBusy(true);
    try {
      const response=await fetch("/api/social/run",{
        method:"POST",headers:{"Content-Type":"application/json","X-AIToolbox-Social":"1"},
        body:JSON.stringify(request),cache:"no-store",signal:AbortSignal.timeout(40_000),
      });
      const body=await response.json();
      const next:SocialResponse = body.result ?? body;
      if(typeof next?.ok!=="boolean")throw new Error("invalid result");
      if(body.usage)setUsage(body.usage);
      setResult(next);
      if(next.ok===false&&next.error.code==="RATE_LIMITED")setRateLimit(next.error);
    } catch {
      setResult(socialError("NETWORK","Could not reach the local Social runner.","Check the local terminal and Monid dashboard before retrying."));
    } finally {setBusy(false);}
  };

  const mcpExample = `{
  "mcpServers": {
    "aitoolbox": {
      "command": "npm",
      "args": ["--silent", "--prefix", "/absolute/path/to/devtoolbox", "run", "mcp"],
      "env": { "MONID_API_KEY": "<your free Monid key>" }
    }
  }
}`;

  return (
    <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
      <RateLimitPopup error={rateLimit} onClose={() => setRateLimit(null)} />
      <section aria-labelledby="social-heading" className="border-b border-border bg-card/30">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
          <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Social" }]} />
          <div className="mt-6 max-w-3xl">
            <h1 id="social-heading" className="flex items-center gap-2 text-balance font-mono text-3xl font-bold leading-tight text-foreground sm:text-4xl">
              <MessagesSquare className="h-7 w-7 shrink-0 text-primary" aria-hidden="true" />
              Social data
            </h1>
            <p className="mt-3 text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
              Search Reddit, TikTok and YouTube, read comments and transcripts, and check creator
              profiles with your local browser workbench or AI agent over MCP. Monid lists
              17 free endpoints for these platforms; 11 are wired into the four tools here. Provider allowance: {FREE_LIMITS.perHour} calls/hour
              and {FREE_LIMITS.perDay}/day per workspace, resetting 00:00 UTC.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Honest note: these are not official Reddit, TikTok or YouTube APIs, and Monid may
              change pricing at any time. Local runs require a verified fixed $0 price and a $0 cost cap; incompatible endpoints are refused.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-10 px-4 py-8">
        <section aria-labelledby="try-heading" className="rounded-lg border border-border bg-card p-4 sm:p-6">
          <h2 id="try-heading" className="flex items-center gap-2 font-mono text-base font-bold text-foreground">
            <KeyRound className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            Social workbench
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Monid does not allow direct hosted browser requests. This public page is a catalogue and request builder.
            Run locally to keep the key out of the browser and avoid a public proxy.
          </p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-relaxed text-muted-foreground">
            <li>Create a free API key at <a href="https://monid.ai" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">monid.ai</a>.</li>
            <li>In your cloned AIToolbox directory, set <code>MONID_API_KEY</code> in the terminal environment. Never paste the secret into a hosted website or commit it.</li>
            <li>Start the local workbench and open <code>http://127.0.0.1:4173/social</code>, or copy a tool call for MCP.</li>
          </ol>
          <div className="mt-3 flex min-w-0 items-start gap-2">
            <pre className="min-w-0 flex-1 overflow-x-auto rounded-md border border-border bg-background p-3 font-mono text-xs">{LOCAL_SETUP}</pre>
            <CopyButton value={LOCAL_SETUP} label="Copy local setup commands" showLabel variant="outline" className="h-11 px-3 text-xs" />
          </div>
          <p role="status" className="mt-3 text-sm text-muted-foreground">
            {local ? keyConfigured ? "Local runner connected. Key configured in the process." : "Local runner connected. No Monid API key configured." : "Hosted mode: build an MCP request below; live execution is local only."}
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="social-tool" className="mb-1 block text-xs font-medium text-foreground">Tool</label>
              <select id="social-tool" disabled={busy} value={tool} onChange={e=>changeTool(e.target.value as SocialToolName)} className={inputClass}>
                {socialToolDocs.map(doc=><option key={doc.name} value={doc.name}>{doc.title}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="social-platform" className="mb-1 block text-xs font-medium text-foreground">Platform</label>
              <select id="social-platform" disabled={busy} value={platform} onChange={e=>{setPlatform(e.target.value as SocialPlatform);setResult(null);}} className={inputClass}>
                {platforms.map(p=><option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="social-query" className="mb-1 block text-xs font-medium text-foreground">{tool==="social_search"?"Search query":tool==="creator_profile"?"Creator handle / ID / URL":"Post or video ID / URL"}</label>
              <input id="social-query" disabled={busy} value={query} maxLength={tool==="social_search"||tool==="creator_profile"?300:500} onChange={e=>{setQuery(e.target.value);setResult(null);}} placeholder={tool==="social_search"?"angular signals":"Enter a platform identifier"} className={inputClass} />
            </div>
            {canLimit&&<div>
              <label htmlFor="social-limit" className="mb-1 block text-xs font-medium text-foreground">Result limit (optional)</label>
              <input id="social-limit" type="number" min={1} max={50} step={1} disabled={busy} value={limit} onChange={e=>{setLimit(e.target.value);setResult(null);}} placeholder="Provider default" className={inputClass} />
            </div>}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" onClick={()=>void run()} disabled={!local||busy||!query.trim()}
              className="inline-flex h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors duration-150 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50">
              {busy?"Running…":"Run locally"}
            </button>
            <CopyButton value={query.trim()?JSON.stringify({name:tool,arguments:args},null,2):""} label="Copy MCP tool call" showLabel variant="outline" className="h-11 px-3 text-xs" disabled={"ok" in validateSocialRequest(tool,args)} />
            {usage&&<p className="font-mono text-xs text-muted-foreground" aria-live="polite">Local attempts: {usage.lastHour}/{usage.perHour} rolling hour · {usage.todayUtc}/{usage.perDay} UTC day. Workspace usage may differ.</p>}
          </div>
          {result?.ok===true ? <SocialResults result={result} /> : result?.ok===false ? (
            <p role="alert" className="mt-4 text-sm text-danger">{result.error.message} {result.error.guidance}</p>
          ) : null}
        </section>

        <section aria-labelledby="tools-heading">
          <h2 id="tools-heading" className="font-mono text-base font-bold text-foreground">The four tools</h2>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {socialToolDocs.map((doc) => (
              <article key={doc.name} className="min-w-0 rounded-md border border-border bg-card px-3 py-2.5">
                <h3 className="font-mono text-sm text-foreground">{doc.name}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{doc.description}</p>
                <dl className="mt-2 space-y-1 text-xs leading-relaxed text-muted-foreground">
                  <div><dt className="inline font-medium text-foreground">Inputs: </dt><dd className="inline">{doc.inputs}</dd></div>
                  <div><dt className="inline font-medium text-foreground">Output: </dt><dd className="inline">{doc.output}</dd></div>
                </dl>
                <div className="mt-2 flex min-w-0 items-center gap-2">
                  <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted-foreground">{doc.example}</span>
                  <CopyButton value={doc.example} label={`Copy example for ${doc.name}`} showLabel variant="outline" className="h-11 px-3 text-xs" />
                </div>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="endpoints-heading">
          <h2 id="endpoints-heading" className="font-mono text-base font-bold text-foreground">
            Endpoint catalogue
          </h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted-foreground">
            17 reference endpoints across Reddit, TikTok and YouTube. Eleven are callable via the four tools; the others are catalogue only.
            Local runs first inspect current price and schema, then POST to <span className="font-mono text-foreground">https://api.monid.ai/v1/run</span>{" "}
            with provider <span className="font-mono text-foreground">sft</span>.
          </p>
          <div className="mt-4 overflow-x-auto rounded-md border border-border">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-card text-muted-foreground">
                  <th scope="col" className="px-3 py-2 font-medium">Platform</th>
                  <th scope="col" className="px-3 py-2 font-medium">Endpoint</th>
                  <th scope="col" className="px-3 py-2 font-medium">Capability</th>
                  <th scope="col" className="px-3 py-2 font-medium">Availability</th>
                </tr>
              </thead>
              <tbody>
                {socialEndpoints.map((row) => (
                  <tr key={`${row.platform}-${row.endpoint}`} className="border-b border-border last:border-0">
                    <td className="px-3 py-2 text-foreground">{row.platform}</td>
                    <td className="px-3 py-2 font-mono text-muted-foreground">{row.endpoint}</td>
                    <td className="px-3 py-2 text-muted-foreground">{row.capability}</td>
                    <td className="px-3 py-2 text-muted-foreground">{Object.values(SOCIAL_ENDPOINTS).some(group=>Object.values(group).includes(row.endpoint))?"Local + MCP":"Reference only"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="limits-heading" className="rounded-lg border border-border bg-card p-4 sm:p-6">
          <h2 id="limits-heading" className="font-mono text-base font-bold text-foreground">Limits, cache and queue</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-muted-foreground">
            <li>Free allowance: {FREE_LIMITS.perHour} social calls/hour and {FREE_LIMITS.perDay}/day per workspace ({FREE_LIMITS.allFreePerDay}/day across all Monid free tools), resetting 00:00 UTC.</li>
            <li>Successful identical requests are cached for 10 minutes in the local process, with bounded storage and same-credential isolation.</li>
            <li>Calls run through a bounded serial queue. Local attempts are conservative estimates; the provider controls workspace usage.</li>
            <li>Hit a limit to see a retry countdown when the provider or local usage supplies a known reset. Unknown limits are labelled honestly. MCP returns a structured RATE_LIMITED error.</li>
            <li>Before running, inspect must verify fixed $0 per-call pricing; every run carries maxCost: 0. Paid, metered, changed or unsupported endpoints are refused.</li>
          </ul>
        </section>

        <section aria-labelledby="mcp-heading" className="rounded-lg border border-border bg-card p-4 sm:p-6">
          <h2 id="mcp-heading" className="font-mono text-base font-bold text-foreground">Use it from your agent (MCP)</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
            The local AIToolbox MCP server exposes the same four tools. Set{" "}
            <span className="font-mono text-foreground">MONID_API_KEY</span> in the server
            environment — the key never leaves your machine except to Monid, and is never
            committed. Without the key the tools return a clear setup error instead of failing.
          </p>
          <div className="mt-3 flex min-w-0 items-start gap-2">
            <pre className="min-w-0 flex-1 overflow-x-auto rounded-md border border-border bg-background p-3 font-mono text-xs leading-relaxed text-foreground">{mcpExample}</pre>
            <CopyButton value={mcpExample} label="Copy MCP configuration" showLabel variant="outline" className="h-11 shrink-0 px-3 text-xs" />
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Only the free provider is enabled. There is no paid fallback, hosted relay or public MCP execution endpoint.{" "}
            <a href="https://monid.ai/free-social-media-scraper" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              Monid Free Social API <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </p>
        </section>
      </div>
    </main>
  );
};

export default Social;
