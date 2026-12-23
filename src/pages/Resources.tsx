import { useMemo, useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import Breadcrumbs from "@/components/Breadcrumbs";
import { resourceCategories, resources } from "@/data/resources";
import { useSEO } from "@/hooks/useSEO";
import { githubRepoLinks, parseGitHubRepo } from "@/lib/githubRepoLinks";
import { cn } from "@/lib/utils";

const categoryHeadingId = (name: string) =>
  `resources-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;

const cardClass =
  "group flex min-h-[52px] min-w-0 flex-col gap-1 rounded-md border border-border bg-card px-3 py-2.5 transition-colors duration-150 hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const Resources = () => {
  useSEO(
    "Developer Resources — DevToolbox",
    "A curated directory of best-in-class external developer tools: GitHub repo tools, IDEs, AI development platforms, personal AI agents, free AI APIs, design, performance, security, deployment, docs and 2026 Dev Wrapped.",
    "/resources",
  );

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");
  const [repoInput, setRepoInput] = useState("");

  const repo = useMemo(() => parseGitHubRepo(repoInput), [repoInput]);
  const repoLinks = useMemo(() => (repo ? githubRepoLinks(repo) : []), [repo]);
  const repoError = repoInput.trim() !== "" && !repo;

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return resources.filter((resource) => {
      if (category !== "All" && resource.category !== category) return false;
      if (!needle) return true;
      return `${resource.name} ${resource.description} ${resource.category}`
        .toLowerCase()
        .includes(needle);
    });
  }, [query, category]);

  const grouped = useMemo(
    () =>
      resourceCategories
        .map((name) => ({ name, items: visible.filter((r) => r.category === name) }))
        .filter((group) => group.items.length > 0),
    [visible],
  );

  return (
    <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
      <section aria-labelledby="resources-heading" className="border-b border-border bg-card/30">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
          <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Resources" }]} />
          <div className="mt-6 max-w-3xl">
            <h1
              id="resources-heading"
              className="text-balance font-mono text-3xl font-bold leading-tight text-foreground sm:text-4xl"
            >
              Developer resources
            </h1>
            <p className="mt-3 text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
              The best external tools for the jobs DevToolbox does not do itself, grouped by what
              you are trying to get done. Every link is the official site and opens in a new tab.
            </p>
            <p className="mt-4 font-mono text-xs text-muted-foreground">
              {resources.length} external resources · {resourceCategories.length} categories
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-8">
        <section aria-labelledby="github-generator-heading" className="rounded-lg border border-border bg-card p-4 sm:p-6">
          <h2 id="github-generator-heading" className="font-mono text-lg font-bold text-foreground">
            GitHub repo tools
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Paste any GitHub repository URL once and get every tool link for that repo: diagram,
            wiki, browser editor, run it, feed it to AI, download it.
          </p>
          <div className="mt-4">
            <label htmlFor="github-repo-input" className="text-xs font-medium text-foreground">
              GitHub repository
            </label>
            <input
              id="github-repo-input"
              type="text"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder="https://github.com/owner/repo"
              value={repoInput}
              onChange={(event) => setRepoInput(event.target.value)}
              aria-invalid={repoError || undefined}
              aria-describedby={repoError ? "github-repo-error" : undefined}
              className="mt-1.5 h-11 w-full min-w-0 rounded-md border border-border bg-background px-3 font-mono text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
            {repoError && (
              <p id="github-repo-error" role="alert" className="mt-1.5 text-xs text-danger">
                Enter a GitHub repository URL or owner/repo, for example facebook/react.
              </p>
            )}
          </div>
          {repo && (
            <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3" aria-label={`Tool links for ${repo.owner}/${repo.repo}`}>
              {repoLinks.map((link) => (
                <li key={link.name} className="min-w-0">
                  <a href={link.url} target="_blank" rel="noopener noreferrer" className={cardClass}>
                    <span className="flex items-center gap-1.5 font-mono text-sm text-foreground">
                      {link.name}
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span className="sr-only">(opens in a new tab)</span>
                    </span>
                    <span className="text-xs leading-relaxed text-muted-foreground">{link.description}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <label htmlFor="resources-search" className="text-xs font-medium text-foreground">
              Search resources
            </label>
            <div className="relative mt-1.5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                id="resources-search"
                type="search"
                autoComplete="off"
                placeholder="Search by name or job, e.g. mock API"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="h-11 w-full min-w-0 rounded-md border border-border bg-card pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              />
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Filter by category">
          {["All", ...resourceCategories].map((name) => (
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
          {visible.length} of {resources.length} resources
        </p>

        {grouped.length === 0 ? (
          <p className="mt-8 text-sm text-muted-foreground">
            No resources match. Clear the search or pick another category.
          </p>
        ) : (
          grouped.map((group) => (
            <section key={group.name} aria-labelledby={categoryHeadingId(group.name)} className="mt-8">
              <h2 id={categoryHeadingId(group.name)} className="border-b border-border pb-2 font-mono text-base font-bold text-foreground">
                {group.name}
              </h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((resource) => (
                  <li key={`${resource.category}-${resource.name}`} className="min-w-0">
                    <a href={resource.url} target="_blank" rel="noopener noreferrer" className={cardClass}>
                      <span className="flex items-center gap-2 font-mono text-sm text-foreground">
                        {resource.logo && (
                          <span
                            aria-hidden="true"
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border bg-secondary font-mono text-[11px] font-bold"
                            style={{ color: resource.logoColor ?? "inherit" }}
                          >
                            {resource.logo}
                          </span>
                        )}
                        {resource.name}
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <span className="sr-only">(opens in a new tab)</span>
                      </span>
                      <span className="text-xs leading-relaxed text-muted-foreground">{resource.description}</span>
                    </a>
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

export default Resources;
