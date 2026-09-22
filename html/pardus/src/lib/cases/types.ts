import type { AppLocale } from "@/i18n/routing";

export const caseCategoryIds = ["web", "commerce", "ai", "automation", "applications", "desktop"] as const;

export type CaseCategoryId = (typeof caseCategoryIds)[number];
export type CaseStudyCategoryId = "all" | CaseCategoryId;

export type CaseFact = {
  label: string;
  value: string;
  translate: "no" | undefined;
};

export type CaseStudy = {
  id: string;
  categoryIds: CaseCategoryId[];
  tag: string;
  title: string;
  summary: string;
  image: {
    src: string;
    width: number;
    height: number;
    alt: string;
  };
  facts: CaseFact[];
};

export type CaseLocaleContent = {
  tag: string;
  title: string;
  summary: string;
  imageAlt: string;
  facts: Record<string, { label: string; value: string }>;
};

export type CaseDefinition = {
  slug: string;
  order?: number;
  published: boolean;
  archived?: boolean;
  categoryIds: CaseCategoryId[];
  image: { file: string; width: number; height: number };
  factOrder: string[];
  nonTranslatableFacts: string[];
  locales: Record<AppLocale, CaseLocaleContent>;
};
