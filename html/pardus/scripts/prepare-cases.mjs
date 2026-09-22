import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const root = resolve(import.meta.dirname, '..');
const source = resolve(root, '../../cases');
const target = resolve(root, 'public/cases');
await rm(target, { recursive: true, force: true });
await mkdir(target, { recursive: true });
// Export only the public case contract and its cover, never arbitrary source files.
for (const folder of await readdir(source, { withFileTypes: true })) {
  if (!folder.isDirectory()) continue;
  const definition = JSON.parse(await readFile(resolve(source, folder.name, 'case.json'), 'utf8'));
  if (!definition.published || definition.archived === true) continue;
  if (definition.slug !== folder.name || !/^[a-z0-9]+(?:-[a-z0-9]+)*\.(?:avif|jpe?g|png|webp)$/.test(definition.image.file)) {
    throw new Error(`Invalid case path: ${folder.name}`);
  }
  const { slug, order, categoryIds, image } = definition;
  const locales = Object.fromEntries(Object.entries(definition.locales).map(([locale, content]) => [locale, {
    title: content.title, tag: content.tag, summary: content.summary, imageAlt: content.imageAlt,
    facts: { primary: content.facts.primary },
  }]));
  const publicCase = { slug, order, published: true, categoryIds, image, factOrder: ['primary'],
    nonTranslatableFacts: definition.nonTranslatableFacts.filter((key) => key === 'primary'), locales };
  await mkdir(resolve(target, folder.name), { recursive: true });
  await writeFile(resolve(target, folder.name, 'case.json'), JSON.stringify(publicCase));
  await cp(resolve(source, folder.name, image.file), resolve(target, folder.name, image.file));
}
