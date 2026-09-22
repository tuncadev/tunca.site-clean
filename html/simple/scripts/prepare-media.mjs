import { cp, mkdir, readdir, readFile, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
const root = resolve(import.meta.dirname, '..');
const cases = resolve(root, '../../cases');
const target = resolve(root, 'public/media');
await rm(target, { recursive: true, force: true });
await mkdir(target, { recursive: true });
for (const folder of await readdir(cases, { withFileTypes: true })) {
  if (!folder.isDirectory()) continue;
  const definition = JSON.parse(await readFile(resolve(cases, folder.name, "case.json"), "utf8"));
  if (!definition.published || definition.archived === true) continue;
  for (const file of await readdir(resolve(cases, folder.name), { withFileTypes: true })) {
    if (!file.isFile() || !/\.(png|jpe?g|webp)$/i.test(file.name) || /placeholder/i.test(file.name)) continue;
    await mkdir(resolve(target, folder.name), { recursive: true });
    await cp(resolve(cases, folder.name, file.name), resolve(target, folder.name, file.name));
  }
}
