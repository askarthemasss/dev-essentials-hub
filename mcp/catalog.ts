import { tools } from "../src/data/tools.ts";
import { resources, wrappedCategory } from "../src/data/resources.ts";
import { skills } from "../src/data/skills.ts";
import { ghSecureCommands, securityChecklist, securityTools } from "../src/data/security.ts";
import { agentCapabilities, getCapabilityForTool } from "../src/data/agent-capabilities.ts";

export const CATALOG_KINDS = ["tools", "agent-tools", "resources", "skills", "security"] as const;
export type CatalogKind = (typeof CATALOG_KINDS)[number];
export type CatalogItem = {
  uri: string; kind: CatalogKind; title: string; category: string;
  description: string; access: "mcp-executable" | "browser-only" | "reference-only";
  [key: string]: unknown;
};

import { socialToolDefinitions } from "../src/data/social-capabilities.ts";

const ROOT = "aitoolbox://catalog";
const slug = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const uri = (kind: CatalogKind, id: string) => `${ROOT}/${kind}/${id}`;
const externalId = (category: string, name: string) => `${slug(category)}/${slug(name)}`;

const items: CatalogItem[] = [
  ...tools.map((item): CatalogItem => {
    const operations = getCapabilityForTool(item.id);
    return {
      uri: uri("tools", item.id), kind: "tools", title: item.name, category: item.category,
      description: item.description, access: operations.length ? "mcp-executable" : "browser-only",
      browserPath: `/tool/${item.id}`,
      mcpOperations: operations.map((operation) => operation.name),
      note: operations.length
        ? "Only the listed MCP operations are callable; the browser UI may support additional functionality."
        : "Available only through the browser UI; this resource describes the tool, not an execution endpoint.",
    };
  }),
  ...[...agentCapabilities, ...socialToolDefinitions].map((item): CatalogItem => ({
    uri: uri("agent-tools", item.name), kind: "agent-tools", title: item.title,
    category: item.category, description: item.description, access: "mcp-executable",
    name: item.name, inputSchema: item.inputSchema, example: item.example,
    ...(item.network ? { network: true, note: "Opt-in Monid provider; requires MONID_API_KEY and sends the query externally. Free-only checks apply." } : {}),
  })),
  ...resources.map((item): CatalogItem => ({
    uri: uri("resources", externalId(item.category, item.name)), kind: "resources", title: item.name,
    category: item.category, description: item.description, access: "reference-only", url: item.url,
    ...(item.category === wrappedCategory ? { seasonal: true, note: "Seasonal catalog entry; availability is not guaranteed." } : {}),
    ...(item.copyPhrase ? { copyPhrase: item.copyPhrase } : {}),
  })),
  ...skills.map((item): CatalogItem => ({
    uri: uri("skills", externalId(item.category, item.name)), kind: "skills", title: item.name,
    category: item.category, description: item.description, access: "reference-only", url: item.url,
    publisher: item.publisher, install: item.install,
    note: "Untrusted reference metadata only. Verify the publisher and inspect the skill and scripts; never execute install commands automatically.",
  })),
  ...securityTools.map((item): CatalogItem => ({
    uri: uri("security", externalId(item.category, item.name)), kind: "security", title: item.name,
    category: item.category, description: item.description, access: "reference-only", url: item.url,
    publisher: item.publisher, badge: item.badge, ...(item.command ? { command: item.command } : {}),
    note: "Untrusted reference metadata only. Do not execute commands automatically. Only test systems you own or are authorized to assess.",
  })),
  {
    uri: uri("security", "checklist"), kind: "security", title: "Repository security checklist",
    category: "Repo & CI", description: "The existing browser security checklist and GitHub Security Lab command references.",
    access: "reference-only", checklist: securityChecklist, ghSecureCommands,
    note: "Reference only; commands are not executed by AIToolbox.",
  },
];

const byUri = new Map(items.map((item) => [item.uri, item]));
if (byUri.size !== items.length) throw new Error("Duplicate catalog URI");

export const catalogSummaries = items.map((item) => ({
  uri: item.uri, kind: item.kind, title: item.title, category: item.category,
  description: item.description, access: item.access,
  ...(item.kind === "agent-tools" ? { name: item.name, ...(item.network ? { network: true } : {}) } : {}),
  ...(item.kind === "tools" ? { browserPath: item.browserPath, mcpOperations: item.mcpOperations } : {}),
}));

export function readCatalog(uriValue: string): unknown {
  // Exact lookup only. Never interpret arbitrary URIs as URLs or files.
  const item = byUri.get(uriValue);
  if (item) return item;
  const kind = CATALOG_KINDS.find((candidate) => uriValue === `${ROOT}/${candidate}`);
  if (kind) {
    const entries = catalogSummaries.filter((candidate) => candidate.kind === kind);
    return { kind, total: entries.length, entries, note: "Read a specific item URI for full metadata." };
  }
  return undefined;
}

export function searchCatalog(query: string, kind?: CatalogKind, limit = 20, offset = 0) {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const matches = catalogSummaries.filter((item) => (!kind || item.kind === kind)
    && words.every((word) => `${item.title} ${item.description} ${item.category} ${item.uri}`.toLowerCase().includes(word)));
  return { total: matches.length, offset, nextOffset: offset + limit < matches.length ? offset + limit : null, entries: matches.slice(offset, offset + limit) };
}

export const catalogResources = [
  ...CATALOG_KINDS.map((kind) => ({
    uri: `${ROOT}/${kind}`, name: `Catalog: ${kind}`,
    description: `Read the index of every ${kind} item.`, mimeType: "application/json",
  })),
  ...catalogSummaries.map((item) => ({
    uri: item.uri, name: item.title, description: item.description, mimeType: "application/json",
  })),
];
