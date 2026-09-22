import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const projectRoot = path.resolve(import.meta.dirname, '..');
const sourceRoot = path.join(projectRoot, 'src');
const stylesRoot = path.join(sourceRoot, 'assets/styles');
const manifestPath = path.join(sourceRoot, 'reference-assets.json');
const forbiddenSource = 'assets/styles/base/global.css';
const requiredSource = 'assets/styles/base/portfolio-foundation.css';

const fail = (message) => {
  throw new Error(`Reference asset validation failed: ${message}`);
};

const isInside = (candidate, parent) =>
  candidate === parent || candidate.startsWith(`${parent}${path.sep}`);

const validateCssBoundaries = (source, css) => {
  const forbiddenPatterns = [
    [/^\s*@import\b/im, '@import'],
    [/^\s*@font-face\b/im, '@font-face'],
    [/\burl\s*\(/i, 'asset URL'],
    [
      /^\s*(?:\*|html|body|img|svg|a|button|input|select)(?=\s*(?:,|\{))/im,
      'broad application reset',
    ],
    [/(^|[\s,{])(?:\.woocommerce|\.woocommerce-page|\.martfury|\.wp-|#wp-)/im, 'CMS selector'],
  ];

  for (const [pattern, label] of forbiddenPatterns) {
    if (pattern.test(css)) fail(`${source} contains a forbidden ${label}`);
  }
};

const rawManifest = await readFile(manifestPath, 'utf8');
const manifest = JSON.parse(rawManifest);

if (manifest.version !== 1) fail('manifest version must be 1');
if (!Array.isArray(manifest.styles) || manifest.styles.length === 0) {
  fail('manifest styles must be a non-empty array');
}

const sources = new Set();
const targets = new Set();

for (const [index, entry] of manifest.styles.entries()) {
  if (!entry || typeof entry.source !== 'string' || typeof entry.target !== 'string') {
    fail(`styles[${index}] must contain string source and target values`);
  }

  const source = entry.source.replaceAll('\\', '/');
  const target = entry.target.replaceAll('\\', '/');

  if (source !== entry.source || target !== entry.target) {
    fail(`styles[${index}] paths must use forward slashes`);
  }
  if (path.posix.isAbsolute(source) || source.split('/').includes('..')) {
    fail(`${source} must be relative to src and cannot traverse directories`);
  }
  if (!source.startsWith('assets/styles/') || path.posix.extname(source) !== '.css') {
    fail(`${source} must be a CSS file under assets/styles/`);
  }
  if (source === forbiddenSource) fail(`${forbiddenSource} cannot be synchronized`);
  if (target !== path.posix.basename(target) || path.posix.extname(target) !== '.css') {
    fail(`${target} must be a CSS basename without directories`);
  }
  if (sources.has(source)) fail(`duplicate source: ${source}`);
  if (targets.has(target)) fail(`duplicate target: ${target}`);

  const absoluteSource = path.resolve(sourceRoot, source);
  if (!isInside(absoluteSource, stylesRoot)) fail(`${source} resolves outside the styles root`);

  const sourceStat = await stat(absoluteSource).catch(() => null);
  if (!sourceStat?.isFile()) fail(`source does not exist: ${source}`);

  const css = await readFile(absoluteSource, 'utf8');
  validateCssBoundaries(source, css);
  sources.add(source);
  targets.add(target);
}

if (!sources.has(requiredSource)) fail(`required foundation is missing: ${requiredSource}`);

console.log(`Validated ${sources.size} portable reference stylesheet(s).`);
