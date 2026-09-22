import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import sharp from "sharp";
import { parseCase, safeFile } from "./parse.ts";
import { stackTechnologies, taxonomyFor } from "../../data/project-taxonomy.ts";
import { locales, type CaseSource, type Locale, type Project, type ProjectMedia } from "./types.ts";

export const casesRoot = path.resolve(process.cwd(), "../../cases");
interface Entry { source: CaseSource; media: Omit<ProjectMedia, "alt" | "caption">[] }

export class CaseRepository {
  private readonly root: string;
  constructor(root: string) { this.root = root; }

  async read(): Promise<Entry[]> {
    const directories = (await readdir(this.root, { withFileTypes: true })).filter((entry) => entry.isDirectory());
    const entries = await Promise.all(directories.map(async (directory) => {
      const folder = path.join(this.root, directory.name);
      const filename = path.join(folder, "case.json");
      const source = parseCase(JSON.parse(await readFile(filename, "utf8")), filename);
      if (source.slug !== directory.name || source.id !== directory.name) throw new Error(`${filename}: id/slug must match directory`);
      if (!source.published || source.extensions.archived === true) return undefined;
      const files = await readdir(folder, { withFileTypes: true });
      const media: Entry["media"] = [];
      const declared = source.media ?? [];
      const placeholders = new Set(declared.filter((item) => item.placeholder).map((item) => item.file));
      for (const file of files) {
        if (!file.isFile() || /placeholder/i.test(file.name) || placeholders.has(file.name) || !/\.(png|webp|jpe?g)$/i.test(file.name)) continue;
        safeFile(file.name, filename);
        const metadata = await sharp(path.join(folder, file.name)).metadata();
        if (!metadata.width || !metadata.height) throw new Error(`${folder}/${file.name}: missing dimensions`);
        media.push({ id: declared.find((item) => item.file === file.name)?.id ?? file.name, file: file.name,
          src: `/simple/media/${source.slug}/${file.name}`, width: metadata.width, height: metadata.height });
      }
      media.sort((a, b) => Number(b.file === source.image.file) - Number(a.file === source.image.file) || a.file.localeCompare(b.file));
      return { source, media };
    }));
    return entries.filter((entry): entry is Entry => !!entry).sort((a, b) => a.source.order - b.source.order || a.source.slug.localeCompare(b.source.slug));
  }
}

const readEntries = cache(() => new CaseRepository(casesRoot).read());
export const getProjects = cache(async (requestedLocale: Locale = "en"): Promise<Project[]> => {
  const entries = await readEntries();
  return entries.map(({ source, media: files }) => {
    const locale = source.locales[requestedLocale] ? requestedLocale : "en";
    const content = source.locales[locale] ?? source.locales.en;
    const overlay = taxonomyFor(source.slug);
    const facts = Object.fromEntries(source.factOrder.map((key) => {
      const fact = content.facts[key] ?? source.locales.en.facts[key];
      return [key, { ...fact, value: source.nonTranslatableFacts.includes(key) ? source.locales.en.facts[key].value : fact.value }];
    }));
    const role = facts.primary?.value ?? "";
    const stack = source.locales.en.facts.system?.value ?? "";
    const media = files.map((file) => ({ ...file,
      alt: content.media?.[file.id]?.alt ?? (file.file === source.image.file && !/placeholder|заповнювач|заполнитель|yer tutucu/i.test(content.imageAlt)
        ? content.imageAlt : `${content.title} — ${file.file === source.image.file ? content.tag : "interface"}`),
      caption: content.media?.[file.id]?.caption,
    }));
    return { id: source.id, slug: source.slug, order: source.order, locale, requestedLocale,
      availableLocales: locales.filter((locale) => !!source.locales[locale]), title: content.title, summary: content.summary, tag: content.tag,
      role, stack, focus: facts.proof?.value ?? "", facts: Object.values(facts),
      categories: source.categoryIds, capabilityIds: source.capabilityIds ?? overlay.capabilityIds,
      technologyIds: source.technologyIds ?? stackTechnologies(stack).map((item) => item.id), context: source.engagement?.context ?? overlay.context,
      flagshipOrder: source.selection?.flagshipOrder ?? overlay.flagshipOrder, featured: source.featured ?? false,
      featuredSecondary: source.featuredSecondary ?? false, cover: media[0], media, source };
  });
});
