import { tools } from "@/data/tools";
import { resources } from "@/data/resources";
import { skills } from "@/data/skills";
import { securityTools } from "@/data/security";
import { agentCapabilities } from "@/data/agent-capabilities";
import { socialToolDefinitions } from "@/data/social-capabilities";
import { dedupeResources } from "./quickOpen";

export type FindKind = "Browser utilities" | "Local MCP operations" | "Social data operations" | "Resources" | "Skills" | "Security references" | "Pages";
export type FindEntry = {
  id: string;
  title: string;
  description: string;
  category: string;
  kind: FindKind;
  target: { path: string } | { url: string };
  aliases?: readonly string[];
  toolIds?: readonly string[];
};

const pages = [
  ["home", "Home", "The AIToolbox homepage", "/"],
  ["agents", "Agent Hub", "Connect local MCP and explore agent capabilities", "/agents"],
  ["tools", "All tools", "Browse the full catalogue", "/tools"],
  ["resources", "Developer resources", "Curated external tools by category", "/resources"],
  ["skills", "Agent skills", "Popular skills from official publishers", "/skills"],
  ["security", "Security tools", "Secure your repo, code and agents", "/security"],
  ["social", "Social data", "Reddit, TikTok and YouTube search, comments, transcripts and creator profiles", "/social"],
  ["usage", "Usage guide", "Shortcuts, privacy and how the tools work", "/usage"],
] as const;

const toolAliases: Record<string, string[]> = {
  "json-formatter": ["pretty print json", "beautify json", "minify json", "validate json"],
  "uuid-generator": ["guid", "unique identifier"],
  "base64": ["b64"],
  "url-encode": ["percent encoding", "uri encoding"],
  "regex-tester": ["regular expression", "regexp"],
  "json-diff": ["compare json"],
};

export const quickFindEntries: readonly FindEntry[] = [
  ...tools.map((tool): FindEntry => ({
    id: `tool:${tool.id}`, title: tool.name, description: tool.description,
    category: tool.category, kind: "Browser utilities", target: { path: `/tool/${tool.id}` },
    aliases: [tool.id, ...(toolAliases[tool.id] ?? [])], toolIds: [tool.id],
  })),
  ...[...agentCapabilities, ...socialToolDefinitions].map((cap): FindEntry => ({
    id: `mcp:${cap.name}`, title: cap.title, description: cap.description,
    category: cap.category, kind: cap.network ? "Social data operations" : "Local MCP operations",
    target: { path: `/agents?mode=callable&q=${encodeURIComponent(cap.name)}#catalog` },
    aliases: [cap.name], toolIds: [...(cap.toolId ? [cap.toolId] : []), ...(cap.relatedToolIds ?? [])],
  })),
  ...dedupeResources(resources).map((resource): FindEntry => ({
    id: `resource:${resource.name}:${resource.url}`, title: resource.name,
    description: resource.description, category: resource.category, kind: "Resources",
    target: { url: resource.url }, aliases: resource.categories,
  })),
  ...skills.map((skill): FindEntry => ({
    id: `skill:${skill.name}:${skill.url}`, title: skill.name,
    description: skill.description, category: skill.category, kind: "Skills",
    target: { url: skill.url }, aliases: [skill.publisher],
  })),
  ...securityTools.map((tool): FindEntry => ({
    id: `security:${tool.name}:${tool.url}`, title: tool.name,
    description: tool.description, category: tool.category, kind: "Security references",
    target: { url: tool.url }, aliases: [tool.publisher],
  })),
  ...pages.map(([id, title, description, path]): FindEntry => ({
    id: `page:${id}`, title, description, category: "Navigation", kind: "Pages", target: { path },
  })),
];

export function normalizeFind(value: string): string {
  return value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

const stop = new Set(["a", "an", "and", "for", "the", "to", "of", "with", "how", "can", "i", "my"]);
const words = (value: string) => normalizeFind(value).split(" ").filter(Boolean);
const meaningful = (value: string) => words(value).filter((word) => !stop.has(word));
const index = quickFindEntries.map((entry, order) => ({
  entry, order, title: normalizeFind(entry.title),
  aliases: (entry.aliases ?? []).map(normalizeFind),
  labels: words([entry.title, ...(entry.aliases ?? [])].join(" ")),
  context: words([entry.category, entry.kind, entry.description].join(" ")),
}));

function score(item: typeof index[number], query: string, terms: string[]): number {
  if (item.title === query) return 1000;
  if (item.aliases.includes(query)) return 950;
  if (item.title.startsWith(query)) return 800;
  if ((" " + item.title).includes(" " + query)) return 750;
  let points = 0;
  for (const term of terms) {
    if (item.labels.includes(term)) points += 20;
    else if (item.labels.some((word) => word.startsWith(term))) points += 12;
    else if (item.context.includes(term)) points += 5;
    else if (term.length >= 3 && item.context.some((word) => word.startsWith(term))) points += 2;
    else return 0;
  }
  return points / terms.length * 10;
}

export type FindGroup = { heading: FindKind | "Top match" | "Related suggestions"; entries: FindEntry[] };

export function searchQuickFind(rawQuery: string): { groups: FindGroup[]; count: number } {
  const query = normalizeFind(rawQuery.slice(0, 300));
  if (!rawQuery.trim()) {
    return { groups: [{ heading: "Pages", entries: quickFindEntries.filter((entry) => entry.kind === "Pages") }], count: 0 };
  }
  if (!query) return { groups: [], count: 0 };
  const terms = meaningful(query);
  const ranked = index.map((item) => ({ ...item, score: score(item, query, terms.length ? terms : words(query)) }))
    .filter((item) => item.score > 0).sort((a, b) => b.score - a.score || a.order - b.order);
  if (!ranked.length) return { groups: [], count: 0 };

  // Show an exact/strong title match first across every catalog, then keep
  // the remaining matches together by type without repeating the top item.
  const top = ranked[0];
  const groups: FindGroup[] = [{ heading: "Top match", entries: [top.entry] }];
  for (const { entry } of ranked.slice(1)) {
    const group = groups.find((group) => group.heading === entry.kind);
    if (group) group.entries.push(entry);
    else groups.push({ heading: entry.kind, entries: [entry] });
  }
  const matchedIds = new Set(ranked.map(({ entry }) => entry.id));
  // Related suggestions require either a real shared browser/MCP mapping or
  // a specific shared label from the query/top match (no category-only guesses).
  const concepts = new Set(meaningful(top.entry.title).filter((word) => word.length >= 3 &&
    !["format", "formatter", "generator", "convert", "converter", "tool", "tools", "test", "code", "data"].includes(word)));
  const related = index.filter(({ entry }) => !matchedIds.has(entry.id) && entry.kind !== "Pages")
    .map(({ entry, labels, order }) => ({
      entry, order,
      relevance: (entry.toolIds?.some((id) => top.entry.toolIds?.includes(id)) ? 100 : 0) +
        [...concepts].filter((concept) => labels.includes(concept) && terms.includes(concept)).length * 10,
    })).filter(({ relevance }) => relevance > 0)
    .sort((a, b) => b.relevance - a.relevance || a.order - b.order).slice(0, 4);
  if (related.length) groups.push({ heading: "Related suggestions", entries: related.map(({ entry }) => entry) });
  return { groups, count: ranked.length };
}
