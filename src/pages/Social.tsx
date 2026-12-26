import { useEffect, useMemo, useRef, useState } from "react";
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
  MonidFreeSocialProvider,
  SocialClient,
  type SocialPlatform,
  type SocialRateLimitError,
  type SocialResponse,
  type SocialToolName,
} from "@/lib/social";
import { cn } from "@/lib/utils";

const KEY_STORAGE = "aitoolbox-monid-key";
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
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [error]);
  const remaining = error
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
                . Resets at{" "}
                <span className="font-mono text-foreground">
                  {error ? new Date(error.resetAt).toUTCString() : ""}
                </span>{" "}
                — retry in{" "}
                <span className="font-mono text-foreground" aria-live="polite">
                  {formatCountdown(remaining)}
                </span>
                .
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

  const clientRef = useRef<SocialClient>();
  if (!clientRef.current) clientRef.current = new SocialClient(new MonidFreeSocialProvider());
  const [apiKey, setApiKey] = useState(() => {
    try { return window.localStorage.getItem(KEY_STORAGE) ?? ""; } catch { return ""; }
  });
  const [tool, setTool] = useState<SocialToolName>("social_search");
  const [platform, setPlatform] = useState<SocialPlatform>("youtube");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SocialResponse | null>(null);
  const [rateLimit, setRateLimit] = useState<SocialRateLimitError["error"] | null>(null);
  const [usage, setUsage] = useState(() => clientRef.current!.usage());

  const platforms = useMemo(
    () => (tool === "social_transcript" ? ["tiktok", "youtube"] : ["reddit", "tiktok", "youtube"]) as SocialPlatform[],
    [tool],
  );
  useEffect(() => {
    if (!platforms.includes(platform)) setPlatform(platforms[0]);
  }, [platforms, platform]);

  const saveKey = (value: string) => {
    setApiKey(value);
    try {
      if (value.trim()) window.localStorage.setItem(KEY_STORAGE, value.trim());
      else window.localStorage.removeItem(KEY_STORAGE);
    } catch { /* key still works for this session */ }
  };

  const run = async () => {
    if (!query.trim() || busy) return;
    setBusy(true);
    const response = await clientRef.current!.run({ tool, platform, query: query.trim() }, apiKey);
    setBusy(false);
    setUsage(clientRef.current!.usage());
    if (!response.ok && response.error.code === "RATE_LIMITED") {
      setRateLimit((response as SocialRateLimitError).error);
      // Keep any previous/cached result visible behind the popup.
      if (!result?.ok) setResult(response);
      return;
    }
    setResult(response);
  };

  const mcpExample = `{
  "mcpServers": {
    "aitoolbox": {
      "command": "npm",
      "args": ["run", "mcp"],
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
              profiles — in your browser or from your AI agent over MCP. Powered by Monid&apos;s
              Free Social API: 17 free endpoints at $0 per call, {FREE_LIMITS.perHour} calls/hour
              and {FREE_LIMITS.perDay}/day per workspace, resetting 00:00 UTC.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Honest note: these are not official Reddit, TikTok or YouTube APIs, and Monid may
              change pricing at any time. Calls here are sent with a $0 cost cap, so a free call
              can never bill your wallet.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-10 px-4 py-8">
        <section aria-labelledby="try-heading" className="rounded-lg border border-border bg-card p-4 sm:p-6">
          <h2 id="try-heading" className="flex items-center gap-2 font-mono text-base font-bold text-foreground">
            <KeyRound className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            Try it with your free key
          </h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-relaxed text-muted-foreground">
            <li>
              Create a free account and API key at{" "}
              <a href="https://monid.ai" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                monid.ai
              </a>{" "}
              — no card required, new accounts get starter credit.
            </li>
            <li>Paste the key below. It is stored only in this browser (localStorage), never sent anywhere except Monid.</li>
            <li>Pick a tool and platform, enter a query, id or handle, and run. Identical requests are cached for 10 minutes and do not spend allowance.</li>
          </ol>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="social-key" className="mb-1 block text-xs font-medium text-foreground">Monid API key</label>
              <input id="social-key" type="password" autoComplete="off" value={apiKey} onChange={(e) => saveKey(e.target.value)} placeholder="Paste your free key" className={inputClass} />
            </div>
            <div>
              <label htmlFor="social-tool" className="mb-1 block text-xs font-medium text-foreground">Tool</label>
              <select id="social-tool" value={tool} onChange={(e) => setTool(e.target.value as SocialToolName)} className={inputClass}>
                {socialToolDocs.map((doc) => <option key={doc.name} value={doc.name}>{doc.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="social-platform" className="mb-1 block text-xs font-medium text-foreground">Platform</label>
              <select id="social-platform" value={platform} onChange={(e) => setPlatform(e.target.value as SocialPlatform)} className={inputClass}>
                {platforms.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="social-query" className="mb-1 block text-xs font-medium text-foreground">Query / id / handle</label>
              <input id="social-query" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="angular signals" className={inputClass} />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={run}
              disabled={busy || !query.trim()}
              className="inline-flex h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors duration-150 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? "Running…" : "Run"}
            </button>
            <p className="font-mono text-xs text-muted-foreground" aria-live="polite">
              Used this session: {usage.lastHour}/{usage.perHour} this hour · {usage.todayUtc}/{usage.perDay} today (UTC)
            </p>
            {!apiKey.trim() ? (
              <p className="text-xs text-muted-foreground">No key yet? The catalogue below is fully browsable; running a tool needs your free key.</p>
            ) : null}
          </div>

          {result ? (
            <div className="mt-4 min-w-0">
              {result.ok ? (
                <p className="mb-2 font-mono text-xs text-muted-foreground">
                  {result.endpoint} {result.cached ? "· cached, no allowance used" : "· live call"}
                </p>
              ) : (
                <p role="alert" className="mb-2 text-sm text-danger">
                  {result.error.message}{" "}
                  {"guidance" in result.error ? result.error.guidance : ""}
                </p>
              )}
              <pre className="max-h-96 overflow-auto rounded-md border border-border bg-background p-3 font-mono text-xs leading-relaxed text-foreground">
                {JSON.stringify(result.ok ? result.data : result.error, null, 2)}
              </pre>
            </div>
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
            17 free endpoints across Reddit, TikTok and YouTube, plus Instagram and LinkedIn
            endpoints in the wider Monid catalog that are not wired into the four tools yet.
            Every call is one POST to <span className="font-mono text-foreground">https://api.monid.ai/v1/run</span>{" "}
            with provider <span className="font-mono text-foreground">sft</span>.
          </p>
          <div className="mt-4 overflow-x-auto rounded-md border border-border">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-card text-muted-foreground">
                  <th scope="col" className="px-3 py-2 font-medium">Platform</th>
                  <th scope="col" className="px-3 py-2 font-medium">Endpoint</th>
                  <th scope="col" className="px-3 py-2 font-medium">Capability</th>
                  <th scope="col" className="px-3 py-2 font-medium">Price</th>
                </tr>
              </thead>
              <tbody>
                {socialEndpoints.map((row) => (
                  <tr key={`${row.platform}-${row.endpoint}`} className="border-b border-border last:border-0">
                    <td className="px-3 py-2 text-foreground">{row.platform}</td>
                    <td className="px-3 py-2 font-mono text-muted-foreground">{row.endpoint}</td>
                    <td className="px-3 py-2 text-muted-foreground">{row.capability}</td>
                    <td className="px-3 py-2 font-mono text-muted-foreground">$0.00</td>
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
            <li>Identical requests are cached for 10 minutes in your browser / MCP process and never spend allowance twice.</li>
            <li>Calls run through a serial queue with a local usage counter, so bursts queue instead of stampeding the limit.</li>
            <li>Hit the limit and you get a popup naming which limit, the exact reset time with a live countdown, whether cached results are still shown, and what to do next. MCP tools return the same details as a structured RATE_LIMITED error.</li>
            <li>Every call carries a $0 cost cap: if an endpoint stops being free, the call is refused instead of billed.</li>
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
            Scaling later: the tools sit behind a provider layer, so a paid Monid plan or an
            official platform API can replace the free provider without changing tool names,
            inputs or your agent prompts.{" "}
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
