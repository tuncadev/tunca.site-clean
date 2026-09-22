import { readFile, writeFile, readdir, stat, mkdir, rename, realpath } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
const casesRoot = path.resolve(import.meta.dirname, "../../cases");
import { parseCase } from "../simple/src/features/projects/parse.ts";

export type CaseFact = { label: string; value: string };

export type CaseLocale = {
  tag: string;
  title: string;
  summary: string;
  imageAlt: string;
  facts: {
    primary: CaseFact;
    system: CaseFact;
    proof: CaseFact;
  };
};

export type CaseFile = {
  id: string;
  slug: string;
  order: number;
  published: boolean;
  archived?: boolean;
  featured: 0 | 1;
  "featured-secondary": 0 | 1;
  git: string;
  categoryIds: string[];
  image: { file: string; width: number; height: number };
  factOrder: string[];
  nonTranslatableFacts: string[];
  locales: Record<string, CaseLocale>;
};

export type CaseSummary = {
  slug: string;
  title: string;
  order: number;
  published: boolean;
  archived?: boolean;
  featured: 0 | 1;
  featuredSecondary: 0 | 1;
  categoryIds: string[];
};

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function resolveCasePath(slug: string): string {
  if (!SLUG_PATTERN.test(slug)) throw new Error("Invalid project slug.");
  const dir = path.join(casesRoot, slug);
  if (path.relative(casesRoot, dir).startsWith("..")) throw new Error("Invalid project slug.");
  return path.join(dir, "case.json");
}

export async function listCaseSlugs(): Promise<string[]> {
  const entries = await readdir(casesRoot, { withFileTypes: true });
  return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
}

export async function readCaseFile(slug: string): Promise<CaseFile> {
  const filePath = resolveCasePath(slug);
  const raw = await readFile(filePath, "utf8");
  return JSON.parse(raw) as CaseFile;
}

export async function writeCaseFile(slug: string, data: CaseFile): Promise<void> {
  const filePath = resolveCasePath(slug);
  await stat(filePath); // this edits an existing project only; see createCaseFile for new ones
  if (!isCaseFile(data, slug)) throw new Error("Invalid case data.");
  const resolved = await realpath(filePath);
  if (!resolved.startsWith((await realpath(casesRoot)) + path.sep)) throw new Error("Invalid case path.");
  const temporary = filePath + ".tmp";
  await writeFile(temporary, JSON.stringify(data, null, 2) + "\n", "utf8");
  await rename(temporary, filePath);
}

/** Creates a new, minimal but valid case.json (unpublished by default), validated against the site's real schema before anything is written to disk. */
export async function createCaseFile(slug: string, title: string): Promise<CaseFile> {
  if (!SLUG_PATTERN.test(slug)) throw new Error("Slug must be lowercase letters, numbers and hyphens only.");
  const dir = path.join(casesRoot, slug);
  if (existsSync(dir)) throw new Error(`A project with the slug "${slug}" already exists.`);

  const summaries = await listCaseSummaries();
  const order = summaries.length ? Math.max(...summaries.map((summary) => summary.order)) + 10 : 10;
  const data: CaseFile = {
    id: slug, slug, order, published: false, featured: 0, "featured-secondary": 0, git: "",
    categoryIds: ["web"], image: { file: "placeholder.png", width: 1440, height: 900 },
    factOrder: ["primary", "system", "proof"], nonTranslatableFacts: ["system"],
    locales: {
      en: {
        tag: "", title, summary: "", imageAlt: "",
        facts: { primary: { label: "Role", value: "" }, system: { label: "Stack", value: "" }, proof: { label: "Focus", value: "" } },
      },
    },
  };
  parseCase(data, `cases/${slug}/case.json`); // validated with the same parser the live site uses

  await mkdir(dir);
  await writeFile(path.join(dir, "case.json"), JSON.stringify(data, null, 2) + "\n", "utf8");
  return data;
}

export async function listCaseSummaries(): Promise<CaseSummary[]> {
  const slugs = await listCaseSlugs();
  const summaries = await Promise.all(
    slugs.map(async (slug): Promise<CaseSummary | null> => {
      try {
        const data = await readCaseFile(slug);
        return {
          slug: data.slug,
          title: data.locales.en?.title ?? data.slug,
          order: data.order,
          published: data.published,
          archived: data.archived === true,
          featured: data.featured ?? 0,
          featuredSecondary: data["featured-secondary"] ?? 0,
          categoryIds: data.categoryIds ?? [],
        };
      } catch {
        return null;
      }
    }),
  );
  return summaries
    .filter((summary): summary is CaseSummary => summary !== null)
    .sort((a, b) => a.order - b.order);
}

export function isCaseFile(value: unknown, expectedSlug: string): value is CaseFile {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  if (record.slug !== expectedSlug) return false;
  if (typeof record.order !== "number") return false;
  if (typeof record.published !== "boolean") return false;
  if (!Array.isArray(record.categoryIds)) return false;
  if (!record.locales || typeof record.locales !== "object") return false;
  const locales = record.locales as Record<string, unknown>;
  if (!locales.en || typeof locales.en !== "object") return false;
  if (record.archived !== undefined && typeof record.archived !== "boolean") return false;
  if (record.id !== expectedSlug) return false;
  if (![0, 1].includes(record.featured as number) || ![0, 1].includes(record["featured-secondary"] as number)) return false;
  if (Number(record.order) <= 0 || !Number.isInteger(record.order)) return false;
  if (!record.categoryIds.length || record.categoryIds.some(id => !["web", "commerce", "ai"].includes(id))) return false;
  try { parseCase(value, `cases/${expectedSlug}/case.json`); } catch { return false; }
  return true;
}
