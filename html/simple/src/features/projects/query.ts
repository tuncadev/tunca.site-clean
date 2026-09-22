import { locales, type Locale, type Project } from "./types.ts";

export interface ProjectQuery { q: string; capability: string; context: string; lang: Locale }
export type SearchValues = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
export function parseQuery(values: SearchValues): ProjectQuery {
  const lang = first(values.lang);
  return {
    q: first(values.q).trim().slice(0, 160), capability: first(values.capability), context: first(values.context),
    lang: locales.includes(lang as Locale) ? lang as Locale : "en",
  };
}
export function queryString(query: ProjectQuery): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (value && !(key === "lang" && value === "en")) params.set(key, value);
  return params.size ? `?${params}` : "";
}
const searchable = (value: string) => value.toLocaleLowerCase().normalize("NFKD").replace(/\p{Diacritic}/gu, "").replace(/[^\p{Letter}\p{Number}]+/gu, " ");
export function filterProjects(projects: Project[], query: ProjectQuery): Project[] {
  const terms = searchable(query.q).split(/\s+/).filter(Boolean);
  return projects.filter((project) => {
    const capabilityMatch = query.capability === "ai-automation"
      ? project.capabilityIds.some((id) => id === "ai-applications" || id === "automation")
      : ["web", "commerce", "ai", "automation", "applications", "desktop"].includes(query.capability)
        ? project.categories.includes(query.capability)
        : project.capabilityIds.includes(query.capability);
    if (query.capability && !capabilityMatch) return false;
    if (query.context && (query.context === "unspecified" ? !!project.context : project.context !== query.context)) return false;
    const content = searchable([project.title, project.summary, project.role, project.focus, project.searchSummary,
      ...project.capabilityIds].join(" "));
    return terms.every((term) => content.includes(term));
  });
}
export const languageTags: Record<Locale, string> = { en: "en", uk: "uk", tr: "tr", "uk-ru": "ru" };
