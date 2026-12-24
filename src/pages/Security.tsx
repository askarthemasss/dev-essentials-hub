import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Search, ShieldAlert, ShieldCheck } from "lucide-react";
import Breadcrumbs from "@/components/Breadcrumbs";
import CopyButton from "@/components/CopyButton";
import {
  ghSecureCommands,
  securityCategories,
  securityChecklist,
  securityTools,
  type SecurityTool,
} from "@/data/security";
import { useSEO } from "@/hooks/useSEO";
import { cn } from "@/lib/utils";

const CHECKLIST_KEY = "devtoolbox-security-checklist";

const categoryHeadingId = (name: string) =>
  `security-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;

const ToolCard = ({ tool }: { tool: SecurityTool }) => (
  <div className="flex h-full min-w-0 flex-col gap-1 rounded-md border border-border bg-card px-3 py-2.5 transition-colors duration-150 hover:border-primary/50">
    <a
      href={tool.url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex min-w-0 flex-1 flex-col gap-1 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <span className="flex items-center gap-1.5 font-mono text-sm text-foreground">
        {tool.name}
        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="sr-only">(opens in a new tab)</span>
      </span>
      <span className="text-xs leading-relaxed text-muted-foreground">{tool.description}</span>
      <span className="mt-1 flex flex-wrap items-center gap-1.5">
        <span className="rounded border border-border bg-secondary px-1.5 py-0.5 text-[11px] font-medium text-foreground">
          {tool.publisher}
        </span>
        <span className="rounded border border-border px-1.5 py-0.5 text-[11px] text-muted-foreground">
          {tool.badge}
        </span>
        <span className="min-w-0 truncate font-mono text-[11px] text-muted-foreground">{tool.url}</span>
      </span>
    </a>
    {tool.command ? (
      <div className="mt-1 flex min-w-0 items-center gap-2">
        <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted-foreground">
          {tool.command}
        </span>
        <CopyButton
          value={tool.command}
          label={`Copy command for ${tool.name}`}
          showLabel
          variant="outline"
          className="h-11 px-3 text-xs"
        />
      </div>
    ) : null}
  </div>
);

const Security = () => {
  useSEO(
    "Security Tools — DevToolbox",
    "Secure your repo in two minutes with gh secure, plus 19 official security tools: secret scanning, code scanning, dependencies, containers, web testing and AI agent security.",
    "/security",
  );

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");
  const [checked, setChecked] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(CHECKLIST_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(CHECKLIST_KEY, JSON.stringify(checked));
    } catch {
      // Checklist still works for this session if storage is unavailable.
    }
  }, [checked]);

  const toggleChecklist = (item: string) =>
    setChecked((prev) => (prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]));

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return securityTools.filter((tool) => {
      if (category !== "All" && tool.category !== category) return false;
      if (!needle) return true;
      return `${tool.name} ${tool.description} ${tool.category} ${tool.publisher}`
        .toLowerCase()
        .includes(needle);
    });
  }, [query, category]);

  const grouped = useMemo(
    () =>
      securityCategories
        .map((name) => ({ name, items: visible.filter((t) => t.category === name) }))
        .filter((group) => group.items.length > 0),
    [visible],
  );

  return (
    <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
      <section aria-labelledby="security-heading" className="border-b border-border bg-card/30">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
          <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Security" }]} />
          <div className="mt-6 max-w-3xl">
            <h1
              id="security-heading"
              className="text-balance font-mono text-3xl font-bold leading-tight text-foreground sm:text-4xl"
            >
              Security tools
            </h1>
            <p className="mt-3 text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
              Official and best-in-class tools to secure your repo, code, dependencies and agents.
              Every card links the exact official URL, with a copyable command where one exists.
            </p>
            <p className="mt-4 font-mono text-xs text-muted-foreground">
              {securityTools.length} tools · {securityCategories.length} categories
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-8">
        <section
          aria-labelledby="gh-secure-heading"
          className="rounded-lg border border-border bg-card p-4 sm:p-6"
        >
          <h2
            id="gh-secure-heading"
            className="flex items-center gap-2 font-mono text-base font-bold text-foreground"
          >
            <ShieldCheck className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            Secure your repo in two minutes
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
            <a
              href="https://github.com/GitHubSecurityLab/gh-secure"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              gh secure
            </a>{" "}
            from GitHub Security Lab enables branch protection, private vulnerability reporting,
            secret scanning, Dependabot and CodeQL with one command. Check status and preview with
            a dry run before you apply anything.
          </p>
          <ul className="mt-4 space-y-2">
            {ghSecureCommands.map((command) => (
              <li key={command} className="flex min-w-0 items-center gap-2">
                <code className="min-w-0 flex-1 truncate rounded-md border border-border bg-secondary px-3 py-2.5 font-mono text-xs text-foreground">
                  {command}
                </code>
                <CopyButton
                  value={command}
                  label={`Copy command: ${command}`}
                  showLabel
                  variant="outline"
                  className="h-11 shrink-0 px-3 text-xs"
                />
              </li>
            ))}
          </ul>

          <h3 className="mt-6 font-mono text-sm font-bold text-foreground">
            Repo security checklist{" "}
            <span className="font-normal text-muted-foreground">
              ({checked.length} of {securityChecklist.length} done, saved in your browser)
            </span>
          </h3>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {securityChecklist.map((item) => (
              <li key={item}>
                <label className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md border border-border px-3 py-2 text-sm text-foreground transition-colors duration-150 hover:border-primary/50">
                  <input
                    type="checkbox"
                    checked={checked.includes(item)}
                    onChange={() => toggleChecklist(item)}
                    className="h-4 w-4 shrink-0 accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  <span className={cn(checked.includes(item) && "text-muted-foreground line-through")}>
                    {item}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="security-safety-heading"
          className="mt-4 rounded-lg border border-border bg-card p-4 sm:p-6"
        >
          <h2
            id="security-safety-heading"
            className="flex items-center gap-2 font-mono text-base font-bold text-foreground"
          >
            <ShieldAlert className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            Scan only what you own
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
            Run these tools only on code, repos and sites you own or have written permission to
            test. For agent security skills like Cloudflare security-audit and Trail of Bits, see
            the{" "}
            <Link
              to="/skills"
              className="text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Skills directory
            </Link>
            .
          </p>
        </section>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <label htmlFor="security-search" className="text-xs font-medium text-foreground">
              Search security tools
            </label>
            <div className="relative mt-1.5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                id="security-search"
                type="search"
                autoComplete="off"
                placeholder="Search by name, publisher or job, e.g. secret scanning"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="h-11 w-full min-w-0 rounded-md border border-border bg-card pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              />
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Filter by category">
          {["All", ...securityCategories].map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={category === name}
              onClick={() => setCategory(name)}
              className={cn(
                "touch-target-y inline-flex h-9 items-center rounded-md border px-2.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                category === name
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {name}
            </button>
          ))}
        </div>

        <p className="mt-4 font-mono text-xs text-muted-foreground" aria-live="polite">
          {visible.length} of {securityTools.length} tools
        </p>

        {grouped.length === 0 ? (
          <p className="mt-8 text-sm text-muted-foreground">
            No security tools match. Clear the search or pick another category.
          </p>
        ) : (
          grouped.map((group) => (
            <section key={group.name} aria-labelledby={categoryHeadingId(group.name)} className="mt-8">
              <h2 id={categoryHeadingId(group.name)} className="border-b border-border pb-2 font-mono text-base font-bold text-foreground">
                {group.name}
              </h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((tool) => (
                  <li key={`${tool.category}-${tool.name}`} className="min-w-0">
                    <ToolCard tool={tool} />
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </main>
  );
};

export default Security;
