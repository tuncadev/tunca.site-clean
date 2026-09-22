import discussProjectJson from "@/content/pages/discuss-project.json";
import aboutJson from "@/content/pages/about.json";
import approachJson from "@/content/pages/approach.json";
import capabilitiesJson from "@/content/pages/capabilities.json";
import contactJson from "@/content/pages/contact.json";
import homeJson from "@/content/pages/home.json";
import independentWorkJson from "@/content/pages/independent-work.json";
import insightsJson from "@/content/pages/insights.json";
import workJson from "@/content/pages/work.json";
import { getLocalizedContent, type LocalizedContent } from "@/content/localization";
import type { AppPathname } from "@/i18n/metadata";
import type { AppLocale } from "@/i18n/routing";

export const workspacePageIds = [
  "home",
  "work",
  "capabilities",
  "approach",
  "independent-work",
  "insights",
  "about",
  "contact",
  "discuss-project",
] as const;

export const additionalWorkspacePageIds = [
  "capabilities",
  "approach",
  "independent-work",
  "insights",
  "about",
  "contact",
  "discuss-project",
] as const;

export type WorkspacePageId = (typeof workspacePageIds)[number];
export type AdditionalWorkspacePageId = (typeof additionalWorkspacePageIds)[number];

export type PageMetadataContent = {
  title: string;
  description: string;
};

export type PageGlobalContent = {
  kicker: string;
  title: string;
  description: string;
};

export type PageLocaleContent = {
  metadata: PageMetadataContent;
  content: PageGlobalContent;
};

export type PageDefinition = {
  id: WorkspacePageId;
  route: AppPathname;
  locales: LocalizedContent<PageLocaleContent>;
};

const pageDefinitions = {
  home: homeJson,
  work: workJson,
  capabilities: capabilitiesJson,
  approach: approachJson,
  "independent-work": independentWorkJson,
  insights: insightsJson,
  about: aboutJson,
  contact: contactJson,
  "discuss-project": discussProjectJson,
} as unknown as Record<WorkspacePageId, PageDefinition>;

export const workspacePages = workspacePageIds.map((id) => pageDefinitions[id]);

export function isWorkspacePageId(value: string): value is WorkspacePageId {
  return workspacePageIds.some((pageId) => pageId === value);
}

export function isAdditionalWorkspacePageId(value: string): value is AdditionalWorkspacePageId {
  return additionalWorkspacePageIds.some((pageId) => pageId === value);
}

export function getPageDefinition(id: WorkspacePageId): PageDefinition {
  return pageDefinitions[id];
}

export function getPageLocaleContent(id: WorkspacePageId, locale: AppLocale): PageLocaleContent {
  return getLocalizedContent(pageDefinitions[id].locales, locale);
}
