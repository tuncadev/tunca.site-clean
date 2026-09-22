import "server-only";

import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import type { AppLocale } from "@/i18n/routing";
import {
  caseCategoryIds,
  type CaseCategoryId,
  type CaseDefinition,
  type CaseLocaleContent,
  type CaseStudy,
} from "@/lib/cases/types";

const casesRoot = path.join(process.cwd(), "public", "cases");
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const imageFilePattern = /^[a-z0-9]+(?:-[a-z0-9]+)*\.(?:avif|jpe?g|png|webp)$/;
const supportedCategories = new Set<string>(caseCategoryIds);

function requireObject(value: unknown, location: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${location} must be an object.`);
  }

  return value as Record<string, unknown>;
}

function requireString(value: unknown, location: string) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${location} must be a non-empty string.`);
  }

  return value;
}

function parseDefinition(value: unknown, folderName: string): CaseDefinition {
  const definition = requireObject(value, `${folderName}/case.json`);
  const slug = requireString(definition.slug, `${folderName}/case.json.slug`);

  if (!slugPattern.test(slug) || slug !== folderName) {
    throw new Error(
      `${folderName}/case.json.slug must match its lowercase kebab-case folder name.`,
    );
  }
  if (
    definition.order !== undefined &&
    (!Number.isInteger(definition.order) || Number(definition.order) <= 0)
  ) {
    throw new Error(`${folderName}/case.json.order must be a positive integer when provided.`);
  }
  if (typeof definition.published !== "boolean") {
    throw new Error(`${folderName}/case.json.published must be boolean.`);
  }
  if (
    !Array.isArray(definition.categoryIds) ||
    definition.categoryIds.length === 0 ||
    definition.categoryIds.some((id) => typeof id !== "string" || !supportedCategories.has(id))
  ) {
    throw new Error(`${folderName}/case.json.categoryIds must use: ${caseCategoryIds.join(", ")}.`);
  }

  const image = requireObject(definition.image, `${folderName}/case.json.image`);
  const imageFile = requireString(image.file, `${folderName}/case.json.image.file`);
  if (!imageFilePattern.test(imageFile)) {
    throw new Error(`${folderName}/case.json.image.file must be a local lowercase image filename.`);
  }
  if (!Number.isInteger(image.width) || Number(image.width) <= 0) {
    throw new Error(`${folderName}/case.json.image.width must be a positive integer.`);
  }
  if (!Number.isInteger(image.height) || Number(image.height) <= 0) {
    throw new Error(`${folderName}/case.json.image.height must be a positive integer.`);
  }

  if (!Array.isArray(definition.factOrder) || definition.factOrder.length === 0) {
    throw new Error(`${folderName}/case.json.factOrder must be a non-empty array.`);
  }
  if (!Array.isArray(definition.nonTranslatableFacts)) {
    throw new Error(`${folderName}/case.json.nonTranslatableFacts must be an array.`);
  }

  return definition as unknown as CaseDefinition;
}

function localizedContent(definition: CaseDefinition, locale: AppLocale): CaseLocaleContent {
  const content = requireObject(
    definition.locales?.[locale],
    `${definition.slug}/case.json.locales.${locale}`,
  );
  requireString(content.tag, `${definition.slug}/case.json.locales.${locale}.tag`);
  requireString(content.title, `${definition.slug}/case.json.locales.${locale}.title`);
  requireString(content.summary, `${definition.slug}/case.json.locales.${locale}.summary`);
  requireString(content.imageAlt, `${definition.slug}/case.json.locales.${locale}.imageAlt`);
  requireObject(content.facts, `${definition.slug}/case.json.locales.${locale}.facts`);

  return content as unknown as CaseLocaleContent;
}

async function loadCase(folderName: string, locale: AppLocale) {
  const caseDirectory = path.join(casesRoot, folderName);
  const definition = parseDefinition(
    JSON.parse(await readFile(path.join(caseDirectory, "case.json"), "utf8")),
    folderName,
  );

  if (!definition.published || definition.archived === true) return null;

  const content = localizedContent(definition, locale);
  const imagePath = path.join(caseDirectory, definition.image.file);
  const imageStats = await stat(imagePath);
  if (!imageStats.isFile())
    throw new Error(`${folderName}/${definition.image.file} is not a file.`);

  const facts = definition.factOrder.map((factId) => {
    const fact = requireObject(
      content.facts[factId],
      `${folderName}/case.json.locales.${locale}.facts.${factId}`,
    );

    return {
      label: requireString(fact.label, `${folderName}.facts.${factId}.label`),
      value: requireString(fact.value, `${folderName}.facts.${factId}.value`),
      translate: definition.nonTranslatableFacts.includes(factId) ? ("no" as const) : undefined,
    };
  });

  return {
    order: definition.order,
    caseStudy: {
      id: definition.slug,
      categoryIds: definition.categoryIds as CaseCategoryId[],
      tag: content.tag,
      title: content.title,
      summary: content.summary,
      image: {
        src: `/pardus/cases/${definition.slug}/${definition.image.file}?v=${Math.trunc(imageStats.mtimeMs)}`,
        width: definition.image.width,
        height: definition.image.height,
        alt: content.imageAlt,
      },
      facts,
    } satisfies CaseStudy,
  };
}

export async function getCases(locale: AppLocale): Promise<CaseStudy[]> {
  const folders = (await readdir(casesRoot, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory() && slugPattern.test(entry.name))
    .map((entry) => entry.name);
  const loadedCases = await Promise.all(folders.map((folder) => loadCase(folder, locale)));

  return loadedCases
    .flatMap((entry) => (entry ? [entry] : []))
    .sort((left, right) => {
      const leftHasOrder = left.order !== undefined;
      const rightHasOrder = right.order !== undefined;

      if (leftHasOrder !== rightHasOrder) return leftHasOrder ? -1 : 1;
      if (left.order !== right.order) return (left.order ?? 0) - (right.order ?? 0);

      return left.caseStudy.id.localeCompare(right.caseStudy.id);
    })
    .map(({ caseStudy }) => caseStudy);
}
