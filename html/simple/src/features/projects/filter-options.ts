import { capabilities, contexts } from "../../data/project-taxonomy.ts";
import type { Project } from "./types.ts";
export interface FilterOption { value: string; label: string }
export function filterOptions(projects: Project[]) {
  const capabilityIds = new Set(projects.flatMap((project) => project.capabilityIds));
  return {
    capabilities: [...capabilityIds].map((id) => ({ value: id, label: capabilities[id] ?? id })).sort((a, b) => a.label.localeCompare(b.label)),
    contexts: [...new Set(projects.flatMap((project) => project.context ? [project.context] : []))].map((id) => ({ value: id, label: contexts[id] })) as FilterOption[],
  };
}
