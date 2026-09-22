import { contexts } from "../../data/project-taxonomy.ts";
import { primaryFilters } from "./presentation.ts";
import type { Project } from "./types.ts";
export interface FilterOption { value: string; label: string }
export function filterOptions(projects: Project[]) {
  const categoryIds = new Set(projects.flatMap((project) => project.categories));
  return {
    capabilities: primaryFilters.filter((item) => categoryIds.has(item.value)),
    contexts: [...new Set(projects.flatMap((project) => project.context ? [project.context] : []))].map((id) => ({ value: id, label: contexts[id] })) as FilterOption[],
  };
}
