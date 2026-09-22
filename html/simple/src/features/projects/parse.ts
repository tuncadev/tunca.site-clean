import { locales, type CaseLocale, type CaseSource, type Fact } from "./types.ts";
import { record, text, strings, number, safeFile } from "./validation.ts";
import { caseAdditions, localeAdditions } from "./additions.ts";
export { safeFile } from "./validation.ts";
function parseLocale(value: unknown, path: string): CaseLocale {
  const item = record(value, path);
  const facts: Record<string, Fact> = {};
  for (const [key, value] of Object.entries(record(item.facts, `${path}.facts`))) {
    const fact = record(value, `${path}.facts.${key}`);
    facts[key] = { label: text(fact.label, `${path}.${key}.label`), value: text(fact.value, `${path}.${key}.value`) };
  }
  return {
    ...localeAdditions(item, path),
    title: text(item.title, `${path}.title`), tag: text(item.tag, `${path}.tag`),
    summary: text(item.summary, `${path}.summary`), imageAlt: text(item.imageAlt, `${path}.imageAlt`), facts,
    ...(typeof item.contribution === "string" ? { contribution: item.contribution } : {}),
    ...(item.problemTerms ? { problemTerms: strings(item.problemTerms, `${path}.problemTerms`) } : {}),
  };
}

/** Validates today's contract. Unknown extensions are preserved, never blindly rendered. */
export function parseCase(value: unknown, path: string): CaseSource {
  const item = record(value, path);
  const slug = text(item.slug, `${path}.slug`);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error(`${path}: invalid slug`);
  if (typeof item.published !== "boolean") throw new Error(`${path}.published: expected boolean`);
  const image = record(item.image, `${path}.image`);
  const translations = record(item.locales, `${path}.locales`);
  const parsedLocales = { en: parseLocale(translations.en, `${path}.locales.en`) } as CaseSource["locales"];
  for (const locale of locales) if (translations[locale]) parsedLocales[locale] = parseLocale(translations[locale], `${path}.locales.${locale}`);
  const result: CaseSource = {
    ...caseAdditions(item, path),
    id: text(item.id, `${path}.id`), slug, published: item.published,
    order: number(item.order, `${path}.order`), categoryIds: strings(item.categoryIds, `${path}.categoryIds`),
    image: { file: safeFile(image.file, `${path}.image.file`), width: number(image.width, `${path}.image.width`), height: number(image.height, `${path}.image.height`) },
    factOrder: strings(item.factOrder, `${path}.factOrder`), nonTranslatableFacts: strings(item.nonTranslatableFacts, `${path}.nonTranslatableFacts`),
    locales: parsedLocales, extensions: item,
  };
  for (const key of ["capabilityIds", "technologyIds", "industryIds", "relatedCaseIds"] as const) {
    if (item[key] !== undefined) result[key] = strings(item[key], `${path}.${key}`);
  }
  if (item.engagement !== undefined) {
    const engagement = record(item.engagement, `${path}.engagement`);
    const context = engagement.context;
    if (context !== undefined && context !== "client" && context !== "personal" && context !== "internal" && context !== "experiment") throw new Error(`${path}: invalid engagement.context`);
    result.engagement = { context, ...(typeof engagement.relationship === "string" ? { relationship: engagement.relationship } : {}) };
  }
  if (item.featured !== undefined) result.featured = item.featured === 1 || item.featured === true;
  if (item["featured-secondary"] !== undefined) result.featuredSecondary = item["featured-secondary"] === 1 || item["featured-secondary"] === true;
  if (item.selection !== undefined) {
    const selection = record(item.selection, `${path}.selection`);
    result.selection = {
      ...(selection.flagshipOrder !== undefined ? { flagshipOrder: number(selection.flagshipOrder, `${path}.selection.flagshipOrder`) } : {}),
      ...(selection.capabilityHighlights ? { capabilityHighlights: strings(selection.capabilityHighlights, `${path}.selection.capabilityHighlights`) } : {}),
    };
  }
  if (item.media !== undefined) {
    if (!Array.isArray(item.media)) throw new Error(`${path}.media: expected array`);
    result.media = item.media.map((value, index) => {
      const media = record(value, `${path}.media[${index}]`);
      return { id: text(media.id, `${path}.media.id`), file: safeFile(media.file, `${path}.media.file`), placeholder: media.placeholder === true };
    });
  }
  for (const key of result.factOrder) if (!result.locales.en.facts[key]) throw new Error(`${path}: factOrder references missing fact ${key}`);
  return result;
}
