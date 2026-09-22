export const locales = ["en", "uk", "tr", "uk-ru"] as const;
export type Locale = (typeof locales)[number];
export type WorkContext = "client" | "personal" | "internal" | "experiment";
export type ProjectStatus = "delivered" | "in-development" | "experimental" | "archived";
export interface Fact { label: string; value: string }
export interface MediaSource {
  id: string;
  file: string;
  width?: number;
  height?: number;
  placeholder?: boolean;
  focalPoint?: { x: number; y: number };
}
export interface CaseStudy {
  problem?: string;
  ownership?: string;
  constraints?: string[];
  architecture?: string;
  decisions?: { decision: string; reason: string }[];
  outcomes?: string[];
  limitations?: string[];
  contentFile?: string;
}
export interface CaseLocale {
  title: string;
  tag: string;
  summary: string;
  imageAlt: string;
  facts: Record<string, Fact>;
  contribution?: string;
  problemTerms?: string[];
  media?: Record<string, { alt?: string; caption?: string }>;
  caseStudy?: CaseStudy;
}
export interface CaseSource {
  id: string;
  slug: string;
  published: boolean;
  order: number;
  categoryIds: string[];
  image: { file: string; width: number; height: number };
  factOrder: string[];
  nonTranslatableFacts: string[];
  locales: Partial<Record<Locale, CaseLocale>> & { en: CaseLocale };
  organization?: { id: string; name: string; parentId?: string; url?: string };
  engagement?: { context?: WorkContext; relationship?: string };
  capabilityIds?: string[];
  technologyIds?: string[];
  industryIds?: string[];
  projectType?: string;
  status?: ProjectStatus;
  selection?: { flagshipOrder?: number; capabilityHighlights?: string[] };
  featured?: boolean;
  featuredSecondary?: boolean;
  media?: MediaSource[];
  links?: { label: string; url: string; kind?: string }[];
  relatedCaseIds?: string[];
  /** Unknown additive fields survive parsing without entering rendered claims. */
  extensions: Record<string, unknown>;
}
export interface ProjectMedia {
  id: string;
  file: string;
  src: string;
  width: number;
  height: number;
  alt: string;
  caption?: string;
}
export interface Project {
  id: string;
  slug: string;
  order: number;
  locale: Locale;
  requestedLocale: Locale;
  availableLocales: Locale[];
  title: string;
  summary: string;
  tag: string;
  role: string;
  stack: string;
  focus: string;
  facts: Fact[];
  categories: string[];
  capabilityIds: string[];
  technologyIds: string[];
  context?: WorkContext;
  flagshipOrder?: number;
  featured: boolean;
  featuredSecondary: boolean;
  cover?: ProjectMedia;
  media: ProjectMedia[];
  source: CaseSource;
}
