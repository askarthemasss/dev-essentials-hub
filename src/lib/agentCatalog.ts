import { agentCapabilities, isMcpExecutable, type AgentCapability } from "@/data/agent-capabilities";
import { socialToolDefinitions } from "@/data/social-capabilities";
import { tools } from "@/data/tools";
import { resources } from "@/data/resources";
import { skills } from "@/data/skills";
import { securityTools } from "@/data/security";

export type CatalogMode = "all" | "callable" | "reference" | "browser";
export type CatalogEntry = {
  id: string;
  title: string;
  description: string;
  category: string;
} & (
  | { mode: "callable"; capability: AgentCapability }
  | { mode: "reference"; source: "Resources" | "Skills" | "Security"; href: string }
  | { mode: "browser"; toolId: string; uri: string }
);

/** The real shared registry defines callable operations; never infer MCP
 * execution from a browser component or from a link in the directory. */
export const agentCatalog: readonly CatalogEntry[] = [
  ...[...agentCapabilities, ...socialToolDefinitions].map((capability): CatalogEntry => ({
    id: `callable:${capability.name}`,
    title: capability.title,
    description: capability.description,
    category: capability.category,
    mode: "callable",
    capability,
  })),
  ...tools.filter((tool) => !isMcpExecutable(tool.id)).map((tool): CatalogEntry => ({
    id: `browser:${tool.id}`,
    title: tool.name,
    description: tool.description,
    category: tool.category,
    mode: "browser",
    toolId: tool.id,
    uri: `aitoolbox://catalog/tools/${tool.id}`,
  })),
  ...resources.map((resource, index): CatalogEntry => ({
    id: `resource:${index}`,
    title: resource.name,
    description: resource.description,
    category: resource.category,
    mode: "reference",
    source: "Resources",
    href: resource.url,
  })),
  ...skills.map((skill, index): CatalogEntry => ({
    id: `skill:${index}`,
    title: skill.name,
    description: `${skill.description} Publisher: ${skill.publisher}.`,
    category: skill.category,
    mode: "reference",
    source: "Skills",
    href: skill.url,
  })),
  ...securityTools.map((tool, index): CatalogEntry => ({
    id: `security:${index}`,
    title: tool.name,
    description: `${tool.description} Publisher: ${tool.publisher}.`,
    category: tool.category,
    mode: "reference",
    source: "Security",
    href: tool.url,
  })),
];

export function parseCatalogMode(mode: string | null): CatalogMode {
  return mode === "callable" || mode === "reference" || mode === "browser" ? mode : "all";
}

export function searchAgentCatalog(query: string, mode: CatalogMode): CatalogEntry[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return agentCatalog.filter((entry) => {
    if (mode !== "all" && entry.mode !== mode) return false;
    const aliases = entry.mode === "callable"
      ? [entry.capability.name, entry.capability.toolId, ...(entry.capability.relatedToolIds ?? [])].join(" ")
      : entry.mode === "reference" ? entry.source : `${entry.toolId} ${entry.uri}`;
    const haystack = `${entry.title} ${entry.description} ${entry.category} ${aliases}`.toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}
