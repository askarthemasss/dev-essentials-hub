import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Search } from "lucide-react";
import Breadcrumbs from "@/components/Breadcrumbs";
import CopyButton from "@/components/CopyButton";
import SectionHeading from "@/components/SectionHeading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { agentCapabilities } from "@/data/agent-capabilities";
import { socialToolDefinitions } from "@/data/social-capabilities";
import { tools } from "@/data/tools";
import { agentCatalog, parseCatalogMode, searchAgentCatalog, type CatalogEntry, type CatalogMode } from "@/lib/agentCatalog";
import { cn } from "@/lib/utils";
import { useSEO } from "@/hooks/useSEO";

const pageTitle = "Agent Hub — Local MCP Tools & Resources — AIToolbox";
const pageDescription = "Connect an AI agent to deterministic tools and discover the AIToolbox browser, resource, skill and security catalogs through a local Model Context Protocol server.";
const repo = "https://github.com/askarthemasss/devtoolbox";
const install = "git clone https://github.com/askarthemasss/devtoolbox.git\ncd devtoolbox\nnpm ci";
const stdio = JSON.stringify({
  mcpServers: {
    aitoolbox: {
      command: "npm",
      args: ["--silent", "--prefix", "/absolute/path/to/devtoolbox", "run", "mcp"],
    },
  },
}, null, 2);
const localHttp = "npm run mcp:http";
const localEndpoint = "http://127.0.0.1:8765/mcp";
const resourceGroups = [
  { title: "Tool index", uri: "aitoolbox://catalog/tools", to: "/tools", detail: "All browser tool metadata, including execution availability." },
  { title: "Agent operations", uri: "aitoolbox://catalog/agent-tools", to: "/agents?mode=callable", detail: "The exact MCP operations, arguments and examples." },
  { title: "External resources", uri: "aitoolbox://catalog/resources", to: "/resources", detail: "Curated link metadata, not third-party page contents." },
  { title: "Agent skills", uri: "aitoolbox://catalog/skills", to: "/skills", detail: "Publisher, source and skill discovery; never auto-installed." },
  { title: "Security references", uri: "aitoolbox://catalog/security", to: "/security", detail: "Security tools and references; not remote scanning." },
  { title: "Security checklist", uri: "aitoolbox://catalog/security/checklist", to: "/security", detail: "Existing repository security checklist and command references; read-only." },
];
const promptExamples = [
  { name: "plan_task", arguments: { goal: "Plan a JSON data migration" } },
  { name: "prepare_context", arguments: { task: "Prepare a large document for review" } },
  { name: "review_structured_output", arguments: { contract: "Produce valid JSON with a status field" } },
  { name: "research_catalog_safely", arguments: { need: "Find relevant official documentation" } },
  { name: "preflight_sensitive_text", arguments: { destination: "An external service" } },
];
const workflow = [
  { title: "Discover", body: "Use tools/list or search_catalog to find the narrowest operation that fits the task. Read an exact catalog URI when you need context." },
  { title: "Validate and transform", body: "Inspect context size, check structured output against supported schema rules, then call a deterministic operation with only the required input." },
  { title: "Verify and hand off", body: "Check the returned result and limitations. Use a browser-only tool or trusted external reference when MCP execution is not available. Ask before external actions." },
];
const modeLabels: { value: CatalogMode; label: string }[] = [
  { value: "all", label: "All" },
  { value: "callable", label: "MCP callable" },
  { value: "reference", label: "Reference" },
  { value: "browser", label: "Browser only" },
];
const pageSize = 24;
const focusLink = "rounded-sm font-medium text-primary underline underline-offset-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function CodeBlock({ value, label }: { value: string; label: string }) {
  return (
    <div className="min-w-0 rounded-md border border-border bg-background">
      <div className="flex min-w-0 items-center justify-between gap-2 border-b border-border px-3 py-1">
        <span className="text-xs font-medium text-foreground">{label}</span>
        <CopyButton value={value} label={`Copy ${label}`} className="touch-target" showLabel />
      </div>
      <pre className="min-w-0 whitespace-pre-wrap break-words p-3 font-mono text-xs leading-relaxed text-foreground [overflow-wrap:anywhere]"><code translate="no">{value}</code></pre>
    </div>
  );
}

function CatalogRow({ entry }: { entry: CatalogEntry }) {
  const badge = entry.mode === "callable" ? (entry.capability.network ? "MCP · external data" : "MCP callable") : entry.mode === "browser" ? "Browser only" : "Reference";
  return (
    <li className="min-w-0 rounded-md border border-border bg-card p-3 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="min-w-0 break-words font-mono text-sm font-bold text-foreground">{entry.title}</h3>
        <span className="shrink-0 rounded-full border border-border bg-secondary px-2 py-1 text-[11px] font-medium text-secondary-foreground">{badge}</span>
      </div>
      {entry.mode === "callable" && <p className="mt-1 break-all font-mono text-xs text-primary" translate="no">{entry.capability.name}</p>}
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{entry.description}</p>
      <p className="mt-2 text-xs text-muted-foreground">{entry.category}{entry.mode === "reference" && ` · ${entry.source}`}</p>
      {entry.mode === "callable" && entry.capability.network && <Link to="/social" className={focusLink}>Social setup and limits</Link>}
      {entry.mode === "callable" && (
        <>
          <details className="mt-3 border-t border-border pt-2">
            <summary className="touch-target-y flex cursor-pointer items-center rounded-sm text-sm font-medium text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card">
              Input schema and example call
            </summary>
            <div className="mt-2 space-y-2">
              <CodeBlock label="example call" value={JSON.stringify({ name: entry.capability.name, arguments: entry.capability.example }, null, 2)} />
              <CodeBlock label="input schema" value={JSON.stringify(entry.capability.inputSchema, null, 2)} />
            </div>
          </details>
          {entry.capability.toolId && <Link className={`touch-target-y mt-1 inline-flex items-center gap-1 text-xs ${focusLink}`} to={`/tool/${entry.capability.toolId}`}>Related browser tool <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>}
        </>
      )}
      {entry.mode === "browser" && (
        <div className="mt-2 flex flex-col items-start gap-2">
          <p className="text-xs text-muted-foreground">MCP can read this tool’s metadata, but cannot execute the browser controls.</p>
          <div className="flex w-full min-w-0 items-center justify-between gap-2">
            <code translate="no" className="min-w-0 break-all text-[11px] text-secondary-foreground">{entry.uri}</code>
            <CopyButton label="Copy browser tool resource URI" value={entry.uri} size="icon" className="touch-target" />
          </div>
          <Link to={`/tool/${entry.toolId}`} className={`touch-target-y inline-flex items-center gap-1 text-xs ${focusLink}`}>Open browser tool <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
        </div>
      )}
      {entry.mode === "reference" && (
        <a className={`touch-target-y mt-2 inline-flex items-center gap-1 text-xs ${focusLink}`} href={entry.href} target="_blank" rel="noopener noreferrer">
          Open source <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" /><span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
    </li>
  );
}

const AgentHub = () => {
  useSEO(pageTitle, pageDescription, "/agents");
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const mode = parseCatalogMode(params.get("mode"));
  const filtered = useMemo(() => searchAgentCatalog(query, mode), [query, mode]);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const rawPage = Number(params.get("page") ?? "1");
  const page = Number.isSafeInteger(rawPage) ? Math.max(1, Math.min(rawPage, pages)) : 1;
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  const references = agentCatalog.filter((entry) => entry.mode === "reference").length;
  const browserOnly = agentCatalog.filter((entry) => entry.mode === "browser").length;

  function updateFilters(next: { q?: string; mode?: CatalogMode; page?: number }, replace = false) {
    // BrowserRouter updates the address synchronously, while a React render may lag.
    // Read the current address here so rapid filter changes merge instead of replacing each other.
    const updated = new URLSearchParams(window.location.search);
    if (next.q !== undefined) {
      if (next.q) updated.set("q", next.q);
      else updated.delete("q");
    }
    if (next.mode !== undefined) {
      if (next.mode === "all") updated.delete("mode");
      else updated.set("mode", next.mode);
    }
    if (next.page !== undefined && next.page > 1) updated.set("page", String(next.page));
    else updated.delete("page");
    setParams(updated, { replace, preventScrollReset: true });
  }

  return (
    <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
      <section aria-labelledby="agents-heading" className="border-b border-border bg-card/30">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
          <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Agent Hub" }]} />
          <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
            <div className="min-w-0">
              <p className="font-mono text-xs text-muted-foreground">Model Context Protocol · Local execution</p>
              <h1 id="agents-heading" className="mt-3 text-balance font-mono text-3xl font-bold leading-tight text-foreground sm:text-4xl">Agent Hub</h1>
              <p className="mt-3 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">Give your AI agent a reliable workbench for formatting, validation, conversion, context preparation and tool discovery. Connect once, then call typed operations instead of inventing scripts or sending data to arbitrary services.</p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Button asChild size="lg"><a href="#connect">Connect your agent <ArrowRight className="h-4 w-4" aria-hidden="true" /></a></Button>
                <Link to="/tools" className={`touch-target-y inline-flex items-center text-sm ${focusLink}`}>Use browser tools instead</Link>
              </div>
            </div>
            <dl className="rounded-lg border border-border bg-card px-4 py-2 text-sm">
              {[
                [agentCapabilities.length + socialToolDefinitions.length, "Callable MCP operations"],
                [tools.length, "Browser tools in the catalog"],
                [references, "External catalog entries"],
              ].map(([count, label]) => (
                <div key={String(label)} className="flex items-baseline justify-between gap-3 border-b border-border py-3 last:border-0">
                  <dt className="text-sm leading-tight text-muted-foreground">{label}</dt>
                  <dd className="font-mono text-xl font-bold tabular-nums text-foreground">{count}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-10 px-4 py-8">
        <section id="connect" aria-labelledby="connect-heading" className="scroll-mt-28">
          <SectionHeading id="connect-heading" title="Connect your agent" />
          <p className="mb-4 max-w-3xl text-sm leading-relaxed text-muted-foreground">Requires Node.js 22.12+ and npm on the computer running your MCP client. Clone and install once. Deterministic tools need no key or hosted account. Optional social operations require MONID_API_KEY and send the selected query to Monid.</p>
          <div className="grid min-w-0 gap-4 lg:grid-cols-2">
            <div className="min-w-0 space-y-3">
              <CodeBlock value={install} label="installation commands" />
              <p className="text-sm leading-relaxed text-muted-foreground">In your MCP host, choose a local stdio server. Replace the absolute path placeholder with your checkout location. The client launches the process; do not run a duplicate server manually.</p>
              <CodeBlock value={stdio} label="MCP host configuration" />
            </div>
            <div className="min-w-0 rounded-lg border border-border bg-card p-4">
              <h3 className="font-mono text-sm font-bold text-foreground">Local HTTP alternative</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">If your local MCP host supports Streamable HTTP, start the loopback-only server from your checkout and connect to the URL below.</p>
              <div className="mt-3 space-y-2">
                <CodeBlock value={localHttp} label="local HTTP command" />
                <CodeBlock value={localEndpoint} label="loopback MCP URL" />
              </div>
              <h3 className="mt-5 font-mono text-sm font-bold text-foreground">Remote access is not live</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">The public AIToolbox site is static. A hosted MCP endpoint is a later option that would need explicit authentication, authorization, quotas and reviewed privacy controls. Do not connect a cloud agent to the loopback URL.</p>
              <a className={`touch-target-y mt-2 inline-flex items-center gap-1 text-sm ${focusLink}`} href={`${repo}/blob/main/docs/MCP.md`} target="_blank" rel="noopener noreferrer">
                MCP setup documentation <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span>
              </a>
            </div>
          </div>
        </section>

        <section aria-labelledby="workflow-heading">
          <SectionHeading id="workflow-heading" title="A reliable agent workflow" />
          <ol className="grid gap-4 sm:grid-cols-3">
            {workflow.map((step, index) => (
              <li key={step.title} className="border-t border-border pt-3">
                <span className="font-mono text-xs tabular-nums text-primary">{String(index + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 font-mono text-sm font-bold text-foreground">{step.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
          <div className="mt-5 rounded-lg border border-border bg-card p-4">
            <h3 className="font-mono text-sm font-bold text-foreground">Reusable MCP prompts</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Use prompts/list and prompts/get to retrieve these local instruction templates. They do not call a model or execute the task for you. Each accepts the named text argument.</p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {promptExamples.map((prompt) => (
                <li key={prompt.name} className="flex min-w-0 items-center justify-between gap-2 rounded-md border border-border bg-background px-3 py-1">
                  <div className="min-w-0">
                    <code translate="no" className="break-all font-mono text-xs text-foreground">{prompt.name}</code>
                    <p className="mt-1 text-xs text-muted-foreground">Argument: <code translate="no">{Object.keys(prompt.arguments)[0]}</code></p>
                  </div>
                  <CopyButton label={`Copy ${prompt.name} prompt example`} value={JSON.stringify(prompt, null, 2)} size="icon" className="touch-target" />
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="catalog-heading" id="catalog" className="scroll-mt-28">
          <SectionHeading id="catalog-heading" title="Explore the capability catalog" />
          <p className="mb-4 max-w-3xl text-sm leading-relaxed text-muted-foreground">Callable entries run in the local MCP process. The {browserOnly} browser-only entries and external references expose discoverable metadata, not automatic execution. Search by a tool name, task, category or MCP operation ID.</p>
          <label htmlFor="agent-search" className="text-sm font-medium text-foreground">Search capabilities</label>
          <div className="relative mt-1.5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="agent-search" type="search" name="q" value={query} placeholder="Try “schema”, “context” or “JSON”…" maxLength={300} autoComplete="off" spellCheck={false} className="h-11 bg-secondary pl-9" onChange={(event) => updateFilters({ q: event.target.value }, true)} />
          </div>
          <div role="group" aria-label="Capability type" className="mt-3 flex flex-wrap items-center gap-2">
            {modeLabels.map(({ value, label }) => (
              <button type="button" key={value} aria-pressed={mode === value} onClick={() => updateFilters({ mode: value })}
                className={cn("touch-target-y rounded-full px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background", mode === value ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:text-foreground")}>{label}</button>
            ))}
          </div>
          <div className="my-4 flex flex-wrap items-center justify-between gap-2">
            <p role="status" className="font-mono text-xs tabular-nums text-muted-foreground">{filtered.length} {filtered.length === 1 ? "entry" : "entries"}{filtered.length > 0 && ` · ${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, filtered.length)} shown`}</p>
            {(query || mode !== "all") && <Button variant="ghost" size="sm" className="touch-target" onClick={() => updateFilters({ q: "", mode: "all" })}>Clear filters</Button>}
          </div>
          {filtered.length === 0 ? (
            <div className="rounded-lg border border-border bg-card p-6 text-center">
              <p className="text-sm text-foreground">No capabilities match your filters.</p>
              <p className="mt-2 text-sm text-muted-foreground">Try another search term or clear your filters.</p>
            </div>
          ) : (
            <ul className="grid min-w-0 gap-2 md:grid-cols-2" aria-label="Capability results">
              {visible.map((entry) => <CatalogRow key={entry.id} entry={entry} />)}
            </ul>
          )}
          {pages > 1 && (
            <nav aria-label="Catalog pages" className="mt-4 flex flex-wrap items-center gap-3">
              <Button size="sm" variant="outline" disabled={page === 1} className="touch-target" onClick={() => updateFilters({ page: page - 1 })}>Previous</Button>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">Page {page} of {pages}</span>
              <Button size="sm" variant="outline" disabled={page === pages} className="touch-target" onClick={() => updateFilters({ page: page + 1 })}>Next</Button>
            </nav>
          )}
        </section>

        <section aria-labelledby="resources-heading">
          <SectionHeading id="resources-heading" title="MCP resources" />
          <p className="mb-4 text-sm leading-relaxed text-muted-foreground">Use resources/list, then resources/read on an exact URI. The local catalog is read-only. External links point to their publishers and are not fetched or installed by the server.</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {resourceGroups.map((resource) => (
              <li key={resource.uri} className="min-w-0 rounded-md border border-border bg-card p-3">
                <Link className={`touch-target-y inline-flex items-center gap-1 font-mono text-sm ${focusLink}`} to={resource.to}>{resource.title} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{resource.detail}</p>
                <div className="mt-2 flex min-w-0 items-center justify-between gap-2">
                  <code translate="no" className="min-w-0 break-all font-mono text-xs text-secondary-foreground">{resource.uri}</code>
                  <CopyButton value={resource.uri} label={`Copy ${resource.title} resource URI`} size="icon" className="touch-target" />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="safety-heading" className="rounded-lg border border-border bg-card p-4 sm:p-6">
          <h2 id="safety-heading" className="font-mono text-base font-bold text-foreground">Local by design, not magic</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
            <li>Browser utilities run in your tab. MCP operations run in your local process; neither needs a hosted upload endpoint.</li>
            <li>Your AI host may send prompts and tool results to its model provider. Check host settings and avoid passing secrets or sensitive data unless you have permission.</li>
            <li>Callable operations have bounded inputs and outputs and do not run arbitrary shell commands, retrieve arbitrary URLs or install third-party skills.</li>
            <li>Estimated context sizes are heuristics; pattern-based secret checks can miss secrets. Verify results and use a specialist security tool where needed.</li>
          </ul>
          <a className={`touch-target-y mt-3 inline-flex items-center gap-1 text-sm ${focusLink}`} href={`${repo}/blob/main/docs/AGENT_ROADMAP.md`} target="_blank" rel="noopener noreferrer">Read the agent roadmap <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a>
        </section>
      </div>
    </main>
  );
};

export default AgentHub;
