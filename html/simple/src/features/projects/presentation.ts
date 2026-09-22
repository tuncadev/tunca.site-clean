import type { Project } from "./types.ts";
import { capabilities } from "../../data/project-taxonomy.ts";

/** Small client view: no raw JSON, alternate locales, or filesystem data. */
export type ProjectPreview = Pick<Project, "id" | "slug" | "title" | "role" | "summary" | "focus" | "stack" | "cover" | "locale" | "context" | "flagshipOrder" | "capabilityIds" | "technologyIds">;
export function projectPreview(project: Project): ProjectPreview {
  const { id, slug, role, summary, focus, stack, cover, locale, context, flagshipOrder, capabilityIds, technologyIds } = project;
  return { id, slug, title: displayTitle(project), role, summary, focus, stack, cover, locale, context, flagshipOrder, capabilityIds, technologyIds };
}
export function displayTitle(project: Pick<Project, "slug" | "title">) {
  return ({ nice: "NiCE", payem: "PayEm" } as Record<string, string>)[project.slug] ?? project.title;
}
export const primaryFilters = [
  { value: "", label: "All" }, { value: "ai-automation", label: "AI + Automation" },
  { value: "full-stack", label: "Full Stack" }, { value: "next-react", label: "Next.js / React" },
  { value: "wordpress", label: "WordPress" }, { value: "commerce", label: "Commerce" },
];
export function capabilityLabel(id: string) {
  return primaryFilters.find((item) => item.value === id)?.label ?? capabilities[id] ?? id;
}
export function orderForBrowser(projects: Project[]): Project[] {
  return [...projects].sort((a, b) => (a.flagshipOrder ?? 100) - (b.flagshipOrder ?? 100) || a.order - b.order || a.slug.localeCompare(b.slug));
}
export function relatedProjects(project: Project, projects: Project[]): Project[] {
  const score = (other: Project) => (project.source.relatedCaseIds?.includes(other.id) ? 100 : 0)
    + other.capabilityIds.filter((id) => project.capabilityIds.includes(id)).length * 2
    + other.technologyIds.filter((id) => project.technologyIds.includes(id)).length;
  return projects.filter((other) => other.id !== project.id && score(other) > 0)
    .sort((a, b) => score(b) - score(a) || a.order - b.order).slice(0, 3);
}
