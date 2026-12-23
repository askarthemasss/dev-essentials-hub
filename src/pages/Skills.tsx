import { useMemo, useState } from "react";
import { ExternalLink, Search, ShieldAlert } from "lucide-react";
import Breadcrumbs from "@/components/Breadcrumbs";
import CopyButton from "@/components/CopyButton";
import { skillCategories, skills, type Skill } from "@/data/skills";
import { useSEO } from "@/hooks/useSEO";
import { cn } from "@/lib/utils";

const categoryHeadingId = (name: string) =>
  `skills-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;

const SkillCard = ({ skill }: { skill: Skill }) => (
  <div className="flex h-full min-w-0 flex-col gap-1 rounded-md border border-border bg-card px-3 py-2.5 transition-colors duration-150 hover:border-primary/50">
    <a
      href={skill.url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex min-w-0 flex-1 flex-col gap-1 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <span className="flex items-center gap-1.5 font-mono text-sm text-foreground">
        {skill.name}
        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="sr-only">(opens in a new tab)</span>
      </span>
      <span className="text-xs leading-relaxed text-muted-foreground">{skill.description}</span>
      <span className="mt-1 flex flex-wrap items-center gap-1.5">
        <span className="rounded border border-border bg-secondary px-1.5 py-0.5 text-[11px] font-medium text-foreground">
          {skill.publisher}
        </span>
        <span className="min-w-0 truncate font-mono text-[11px] text-muted-foreground">{skill.url}</span>
      </span>
    </a>
    <div className="mt-1 flex min-w-0 items-center gap-2">
      <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted-foreground">
        {skill.install}
      </span>
      <CopyButton
        value={skill.install}
        label={`Copy install command for ${skill.name}`}
        showLabel
        variant="outline"
        className="h-11 px-3 text-xs"
      />
    </div>
  </div>
);

const Skills = () => {
  useSEO(
    "Agent Skills — DevToolbox",
    "Popular agent skills from official publishers only, with exact GitHub URLs and install commands: security, agent workflow, design, testing, backend, cloud, AI and MCP skills.",
    "/skills",
  );

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return skills.filter((skill) => {
      if (category !== "All" && skill.category !== category) return false;
      if (!needle) return true;
      return `${skill.name} ${skill.description} ${skill.category} ${skill.publisher}`
        .toLowerCase()
        .includes(needle);
    });
  }, [query, category]);

  const grouped = useMemo(
    () =>
      skillCategories
        .map((name) => ({ name, items: visible.filter((s) => s.category === name) }))
        .filter((group) => group.items.length > 0),
    [visible],
  );

  return (
    <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
      <section aria-labelledby="skills-heading" className="border-b border-border bg-card/30">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
          <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Skills" }]} />
          <div className="mt-6 max-w-3xl">
            <h1
              id="skills-heading"
              className="text-balance font-mono text-3xl font-bold leading-tight text-foreground sm:text-4xl"
            >
              Agent skills
            </h1>
            <p className="mt-3 text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
              Popular skills for coding agents, from official publishers or proven authors only.
              Every card links the exact GitHub URL and copies an install command pinned to it.
            </p>
            <p className="mt-4 font-mono text-xs text-muted-foreground">
              {skills.length} skills · {skillCategories.length} categories
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-8">
        <section
          aria-labelledby="skills-safety-heading"
          className="rounded-lg border border-border bg-card p-4 sm:p-6"
        >
          <h2
            id="skills-safety-heading"
            className="flex items-center gap-2 font-mono text-base font-bold text-foreground"
          >
            <ShieldAlert className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            Install skills like software
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
            Fake skills copying popular names have spread malware through skill directories, so a
            familiar name proves nothing. Verify the publisher and the exact URL on the card, read
            the SKILL.md and every script before installing, and never run a setup script a skill
            tells you to run on install. When in doubt, skip it.
          </p>
        </section>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <label htmlFor="skills-search" className="text-xs font-medium text-foreground">
              Search skills
            </label>
            <div className="relative mt-1.5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                id="skills-search"
                type="search"
                autoComplete="off"
                placeholder="Search by name, publisher or job, e.g. security audit"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="h-11 w-full min-w-0 rounded-md border border-border bg-card pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              />
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Filter by category">
          {["All", ...skillCategories].map((name) => (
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
          {visible.length} of {skills.length} skills
        </p>

        {grouped.length === 0 ? (
          <p className="mt-8 text-sm text-muted-foreground">
            No skills match. Clear the search or pick another category.
          </p>
        ) : (
          grouped.map((group) => (
            <section key={group.name} aria-labelledby={categoryHeadingId(group.name)} className="mt-8">
              <h2 id={categoryHeadingId(group.name)} className="border-b border-border pb-2 font-mono text-base font-bold text-foreground">
                {group.name}
              </h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((skill) => (
                  <li key={`${skill.category}-${skill.name}`} className="min-w-0">
                    <SkillCard skill={skill} />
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

export default Skills;
