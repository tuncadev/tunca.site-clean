import type { CaseLocale, CaseSource, CaseStudy } from "./types.ts";
import { record, text, strings } from "./validation.ts";

function parseStudy(value: unknown, path: string): CaseStudy {
  const item = record(value, path);
  const result: CaseStudy = {};
  for (const key of ["problem", "ownership", "architecture", "contentFile"] as const) if (item[key] !== undefined) result[key] = text(item[key], `${path}.${key}`);
  for (const key of ["constraints", "outcomes", "limitations"] as const) if (item[key] !== undefined) result[key] = strings(item[key], `${path}.${key}`);
  if (item.decisions !== undefined) {
    if (!Array.isArray(item.decisions)) throw new Error(`${path}.decisions: expected array`);
    result.decisions = item.decisions.map((value) => {
      const decision = record(value, `${path}.decisions`);
      return { decision: text(decision.decision, `${path}.decision`), reason: text(decision.reason, `${path}.reason`) };
    });
  }
  return result;
}
export function localeAdditions(item: Record<string, unknown>, path: string): Pick<CaseLocale, "media" | "caseStudy"> {
  const result: Pick<CaseLocale, "media" | "caseStudy"> = {};
  if (item.caseStudy !== undefined) result.caseStudy = parseStudy(item.caseStudy, `${path}.caseStudy`);
  if (item.media !== undefined) {
    result.media = {};
    for (const [id, value] of Object.entries(record(item.media, `${path}.media`))) {
      const media = record(value, `${path}.media.${id}`);
      result.media[id] = { ...(media.alt !== undefined ? { alt: text(media.alt, `${path}.media.alt`) } : {}), ...(media.caption !== undefined ? { caption: text(media.caption, `${path}.media.caption`) } : {}) };
    }
  }
  return result;
}
export function caseAdditions(item: Record<string, unknown>, path: string): Pick<CaseSource, "organization" | "projectType" | "status" | "links"> {
  const result: Pick<CaseSource, "organization" | "projectType" | "status" | "links"> = {};
  if (item.organization !== undefined) {
    const org = record(item.organization, `${path}.organization`);
    result.organization = { id: text(org.id, `${path}.organization.id`), name: text(org.name, `${path}.organization.name`),
      ...(org.parentId !== undefined ? { parentId: text(org.parentId, `${path}.organization.parentId`) } : {}),
      ...(org.url !== undefined ? { url: text(org.url, `${path}.organization.url`) } : {}) };
  }
  if (item.projectType !== undefined) result.projectType = text(item.projectType, `${path}.projectType`);
  if (item.status !== undefined) {
    if (item.status !== "delivered" && item.status !== "in-development" && item.status !== "experimental" && item.status !== "archived") throw new Error(`${path}.status: unsupported status`);
    result.status = item.status;
  }
  if (item.links !== undefined) {
    if (!Array.isArray(item.links)) throw new Error(`${path}.links: expected array`);
    result.links = item.links.map((value) => {
      const link = record(value, `${path}.links`);
      return { label: text(link.label, `${path}.links.label`), url: text(link.url, `${path}.links.url`), ...(link.kind !== undefined ? { kind: text(link.kind, `${path}.links.kind`) } : {}) };
    });
  }
  return result;
}
