import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const cases = [];
for (const folder of await readdir(path.join(root, 'cases'), { withFileTypes: true })) {
  if (!folder.isDirectory()) continue;
  const item = JSON.parse(await readFile(path.join(root, 'cases', folder.name, 'case.json'), 'utf8'));
  if (!item.published || item.archived || !item.locales?.en) continue;
  const content = item.locales.en;
  const facts = (item.factOrder || []).map(key => content.facts?.[key]).filter(Boolean);
  cases.push({ slug: item.slug, title: content.title,
    draft: [content.title, content.summary, ...facts.map(fact => fact.label + ': ' + fact.value)].filter(Boolean).join('\n\n') });
}
await writeFile(path.join(root, 'deployment/release/case-drafts.json'), JSON.stringify(cases));
