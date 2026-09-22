import { cp, mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
const root = resolve(import.meta.dirname, '..');
const target = resolve(root, 'public/cases');
await mkdir(resolve(root, 'public'), { recursive: true });
await rm(target, { recursive: true, force: true });
await cp(resolve(root, '../../cases'), target, { recursive: true });
