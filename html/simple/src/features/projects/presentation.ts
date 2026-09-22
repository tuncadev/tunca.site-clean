import type { Project } from "./types.ts";
import { capabilities } from "../../data/project-taxonomy.ts";

/** Small client view: no raw JSON, alternate locales, or filesystem data. */
export type ProjectPreview = Pick<Project, "id" | "slug" | "title" | "role" | "summary" | "focus" | "cover" | "locale" | "context" | "flagshipOrder" | "capabilityIds">;
export function projectPreview(project: Project): ProjectPreview {
  const { id, slug, role, summary, focus, cover, locale, context, flagshipOrder, capabilityIds } = project;
  return { id, slug, title: displayTitle(project), role, summary, focus, cover, locale, context, flagshipOrder, capabilityIds };
}
export function displayTitle(project: Pick<Project, "slug" | "title">) {
  return ({ nice: "NiCE", payem: "PayEm" } as Record<string, string>)[project.slug] ?? project.title;
}
export const primaryFilters = [
  { value: "", label: "All" }, { value: "web", label: "Web platforms" },
  { value: "commerce", label: "Commerce" }, { value: "ai", label: "AI applications" },
  { value: "automation", label: "Automation" }, { value: "applications", label: "Applications" },
  { value: "desktop", label: "Desktop applications" },
];
export function capabilityLabel(id: string) {
  return primaryFilters.find((item) => item.value === id)?.label ?? capabilities[id] ?? id;
}
export function orderForBrowser(projects: Project[]): Project[] {
  return [...projects].sort((a, b) => (a.flagshipOrder ?? 100) - (b.flagshipOrder ?? 100) || a.order - b.order || a.slug.localeCompare(b.slug));
}
export function relatedProjects(project: Project, projects: Project[]): Project[] {
  const score = (other: Project) => (project.relatedCaseIds?.includes(other.id) ? 100 : 0)
    + other.capabilityIds.filter((id) => project.capabilityIds.includes(id)).length * 2;
  return projects.filter((other) => other.id !== project.id && score(other) > 0)
    .sort((a, b) => score(b) - score(a) || a.order - b.order).slice(0, 3);
}
