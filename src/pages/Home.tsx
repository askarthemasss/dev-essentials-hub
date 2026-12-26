import { useId, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CloudOff, Command, Search, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import CategoryIndexPanel from "@/components/CategoryIndexPanel";
import SectionHeading from "@/components/SectionHeading";
import ResourceCard from "@/components/ResourceCard";
import ToolLink from "@/components/ToolLink";
import { popularTools } from "@/data/curated";
import { directoryCategories, directoryResources, wrappedResources } from "@/data/resources";
import { skillCategories, skills } from "@/data/skills";
import { securityCategories, securityTools } from "@/data/security";
import { isWrappedSeason } from "@/lib/wrapped";
import { agentCapabilities } from "@/data/agent-capabilities";
import { tools, type Tool } from "@/data/tools";
import { useRecentTools } from "@/hooks/useRecentTools";
import { useSEO } from "@/hooks/useSEO";

const guideLinkClass =
  "inline-flex items-center gap-1 rounded-sm text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const steps = [
  {
    title: "Find",
    body: "Search the directory or open quick search with ⌘K. Twelve categories, no nested menus.",
  },
  {
    title: "Work",
    body: "Paste input and set an option. Many tools update as you type; others run on one clear action.",
  },
  {
    title: "Keep",
    body: "Copy the result or star the tool. Favorites and recent tools stay in this browser.",
  },
];

const Home = () => {
  const searchId = useId();
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const { recent } = useRecentTools();

  useSEO(
    "AIToolbox — Local Developer Tools & AI Agent Utilities",
    `${tools.length} browser-based developer tools and a local MCP workbench for AI agents. Format, validate, convert and inspect data without a hosted upload endpoint.`,
    "/",
  );

  const recentTools = useMemo(
    () =>
      recent
        .map((id) => tools.find((tool) => tool.id === id))
        .filter((tool): tool is Tool => Boolean(tool)),
    [recent],
  );

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/tools?q=${encodeURIComponent(trimmed)}` : "/tools");
  };

  return (
    <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
      <section aria-labelledby="home-heading" className="border-b border-border">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 lg:grid-cols-12 lg:gap-12 lg:py-16">
          <div className="min-w-0 lg:col-span-7">
            <p className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
              Local-first tools for people and agents
            </p>

            <h1
              id="home-heading"
              className="mt-4 text-balance font-mono text-4xl font-bold leading-[1.08] text-foreground sm:text-5xl lg:text-[3.25rem]"
            >
              One toolbox. For people and agents.
            </h1>

            <p className="mt-4 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground">
              Give your AI agent a local MCP toolbox, or open one of {tools.length} browser utilities
              yourself. Format, validate, convert and inspect data without a hosted upload endpoint.
            </p>

            <form role="search" onSubmit={handleSearch} className="mt-6 flex max-w-xl flex-col gap-2 sm:flex-row">
              <div className="relative min-w-0 flex-1">
                <label htmlFor={searchId} className="sr-only">
                  Search {tools.length} developer tools
                </label>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id={searchId}
                  name="q"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Try “JWT”, “diff” or “base64”…"
                  autoComplete="off"
                  spellCheck={false}
                  className="h-11 border-border bg-secondary pl-9 font-mono text-base placeholder:text-muted-foreground md:text-sm"
                />
              </div>
              <Button type="submit" className="h-11 shrink-0 gap-2 px-5">
                Search tools
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </form>

            <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
              <li className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Runs locally
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CloudOff className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                No uploads
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Command className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>
                  <kbd className="rounded border border-border bg-card px-1 font-mono text-[11px] text-foreground">
                    ⌘&nbsp;K
                  </kbd>{" "}
                  quick open
                </span>
              </li>
            </ul>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button asChild variant="outline" className="touch-target">
                <Link to="/agents">Connect an AI agent <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
              </Button>
              <span className="font-mono text-xs text-muted-foreground">{agentCapabilities.length} deterministic MCP operations</span>
            </div>

            <Link
              to="/usage"
              className="mt-6 inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              Read the 60-second guide
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="min-w-0 lg:col-span-5">
            <CategoryIndexPanel />
          </div>
        </div>
      </section>

      {isWrappedSeason() && (
        <div className="mx-auto max-w-6xl px-4 pt-6">

          <section aria-labelledby="wrapped-heading" className="wrapped-glow relative overflow-hidden rounded-xl border border-primary/50 bg-card p-5 sm:p-6">
            <p className="wrapped-sparkle font-mono text-xs text-primary">✨ Seasonal · until 31 January 2027</p>
            <h2 id="wrapped-heading" className="mt-2 font-mono text-lg font-bold text-foreground">
              Find your 2026 Dev Wrapped
            </h2>
            <p className="mt-1 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">
              Every developer year-in-review in one place: official Wrapped pages plus the best
              unofficial GitHub ones, labelled as such.
            </p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {wrappedResources.map((resource) => (
                <li key={resource.name} className="min-w-0">
                  <ResourceCard
                    resource={resource}
                    className="h-full bg-background hover:border-primary/70 hover:shadow-[0_0_18px_rgba(6,208,249,0.25)]"
                  />
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      <div className="mx-auto max-w-6xl px-4 py-10">
        <section aria-labelledby="popular-heading">
          <SectionHeading
            id="popular-heading"
            title="Start with a common job"
            action={
              <Link to="/tools" className={guideLinkClass}>
                All {tools.length} tools
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          />
          <div className="grid gap-x-8 sm:grid-cols-2">
            {popularTools.map((tool) => (
              <ToolLink key={tool.id} tool={tool} />
            ))}
          </div>
        </section>

        {recentTools.length > 0 && (
          <section aria-labelledby="recent-heading" className="mt-10">
            <SectionHeading
              id="recent-heading"
              title="Continue where you left off"
              action={
                <Link to="/tools" className={guideLinkClass}>
                  Full directory
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              }
            />
            <div className="grid gap-x-8 sm:grid-cols-2">
              {recentTools.map((tool) => (
                <ToolLink key={tool.id} tool={tool} showDescription={false} />
              ))}
            </div>
          </section>
        )}


        <section aria-labelledby="resources-heading" className="mt-12 rounded-lg border border-border bg-card p-5 sm:p-6">
          <div className="sm:flex sm:items-center sm:justify-between sm:gap-6">
            <div className="min-w-0">
              <h2 id="resources-heading" className="font-mono text-base font-bold text-foreground">
                Beyond the workbench
              </h2>
              <p className="mt-1 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">
                {directoryResources.length} curated external tools across {directoryCategories.length}{" "}
                categories — GitHub repo tools, IDEs, AI development platforms, personal AI
                agents, free AI APIs, design, performance, security and deployment — plus a
                generator that turns one repo URL into every tool link
                for it. Counted separately from the {tools.length} built-in tools.
              </p>
            </div>
            <Link to="/resources" className={`${guideLinkClass} mt-4 shrink-0 sm:mt-0`}>
              Browse resources
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section aria-labelledby="skills-heading" className="mt-4 rounded-lg border border-border bg-card p-5 sm:p-6">
          <div className="sm:flex sm:items-center sm:justify-between sm:gap-6">
            <div className="min-w-0">
              <h2 id="skills-heading" className="font-mono text-base font-bold text-foreground">
                Agent skills, from the source
              </h2>
              <p className="mt-1 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">
                {skills.length} popular skills across {skillCategories.length} categories, from
                official publishers only, each with its exact GitHub URL and a copyable install
                command. Fake skills copy popular names, so verify the publisher before installing.
              </p>
            </div>
            <Link to="/skills" className={`${guideLinkClass} mt-4 shrink-0 sm:mt-0`}>
              Browse skills
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section aria-labelledby="security-heading" className="mt-4 rounded-lg border border-border bg-card p-5 sm:p-6">
          <div className="sm:flex sm:items-center sm:justify-between sm:gap-6">
            <div className="min-w-0">
              <h2 id="security-heading" className="font-mono text-base font-bold text-foreground">
                Secure your repo in two minutes
              </h2>
              <p className="mt-1 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">
                {securityTools.length} official security tools across {securityCategories.length}{" "}
                categories, led by gh secure from GitHub Security Lab, plus a repo security
                checklist you can tick off in your browser.
              </p>
            </div>
            <Link to="/security" className={`${guideLinkClass} mt-4 shrink-0 sm:mt-0`}>
              Browse security
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section aria-labelledby="social-heading" className="mt-4 rounded-lg border border-border bg-card p-5 sm:p-6">
          <div className="sm:flex sm:items-center sm:justify-between sm:gap-6">
            <div className="min-w-0">
              <h2 id="social-heading" className="font-mono text-base font-bold text-foreground">
                Social data for people and agents
              </h2>
              <p className="mt-1 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">
                Search Reddit, TikTok and YouTube, read comments and transcripts, and check
                creator profiles using four opt-in tools, with 17 reference endpoints. Run locally or over MCP with your own free key.
              </p>
            </div>
            <Link to="/social" className={`${guideLinkClass} mt-4 shrink-0 sm:mt-0`}>
              Browse social
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section aria-labelledby="how-heading" className="mt-12">
          <SectionHeading
            id="how-heading"
            title="The workbench in three moves"
            action={
              <Link to="/usage" className={guideLinkClass}>
                Read the guide
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          />
          <ol className="grid gap-6 sm:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="border-t border-border pt-4">
                <span className="font-mono text-[11px] tabular-nums text-primary">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-2 font-mono text-sm font-bold text-foreground">{step.title}</h3>
                <p className="mt-1.5 text-pretty text-sm leading-relaxed text-muted-foreground">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section aria-labelledby="privacy-heading" className="border-y border-border bg-card/40">
        <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 gap-4">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"
              aria-hidden="true"
            >
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 id="privacy-heading" className="font-mono text-base font-bold text-foreground">
                Local processing, no upload endpoint.
              </h2>
              <p className="mt-1 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">
                No account, hosted upload endpoint or telemetry. The optional MCP server runs separately on your machine. External image previews are off by default;
                enabling them or following links contacts external hosts. Favorites and recent tools stay in local storage.
              </p>
            </div>
          </div>
          <Link to="/usage#privacy" className={`${guideLinkClass} shrink-0`}>
            Read the privacy notes
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </main>
  );
};

export default Home;
