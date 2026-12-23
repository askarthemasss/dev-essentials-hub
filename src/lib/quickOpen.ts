import type { Resource } from "@/data/resources";

export interface QuickOpenResource extends Resource {
  /** Every category this resource is listed under, for search. */
  categories: string[];
}

/**
 * Resources can be listed under more than one category (e.g. Bundlephobia in
 * Performance and Packages). Quick Open shows each resource once, keeping all
 * of its categories searchable.
 */
export function dedupeResources(resources: Resource[]): QuickOpenResource[] {
  const byKey = new Map<string, QuickOpenResource>();

  for (const resource of resources) {
    const key = `${resource.name.toLowerCase()}|${resource.url}`;
    const existing = byKey.get(key);
    if (existing) {
      if (!existing.categories.includes(resource.category)) {
        existing.categories.push(resource.category);
      }
    } else {
      byKey.set(key, { ...resource, categories: [resource.category] });
    }
  }

  return [...byKey.values()];
}

export function quickOpenResourceValue(resource: QuickOpenResource): string {
  return `${resource.name} ${resource.description} ${resource.categories.join(" ")} resource external`;
}
