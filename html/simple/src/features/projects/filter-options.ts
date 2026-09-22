import { capabilities, contexts, stackTechnologies } from "../../data/project-taxonomy.ts";
import type { Project } from "./types.ts";
export interface FilterOption { value: string; label: string }
export function filterOptions(projects: Project[]) {
  const capabilityIds = new Set(projects.flatMap((project) => project.capabilityIds));
  const technologies = new Map<string, string>();
  for (const project of projects) {
    const labels = new Map(stackTechnologies(project.stack).map((item) => [item.id, item.label]));
    for (const id of project.technologyIds) technologies.set(id, labels.get(id) ?? id);
  }
  return {
    capabilities: [...capabilityIds].map((id) => ({ value: id, label: capabilities[id] ?? id })).sort((a, b) => a.label.localeCompare(b.label)),
    technologies: [...technologies].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label)),
    contexts: [...new Set(projects.flatMap((project) => project.context ? [project.context] : []))].map((id) => ({ value: id, label: contexts[id] })) as FilterOption[],
  };
}
