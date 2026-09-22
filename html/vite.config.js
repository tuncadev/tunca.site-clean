import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import { ViteEjsPlugin } from 'vite-plugin-ejs';
import { PagesIndexPlugin } from './scripts/pages-index-plugin.js';
import { PardusStaticPlugin } from './scripts/pardus-static-plugin.js';
import { CaseEditorPlugin } from './scripts/case-editor-plugin.ts';

const workspace = import.meta.dirname;
const root = resolve(workspace, 'src');
const input = Object.fromEntries(
  readdirSync(root)
    .filter((file) => file.endsWith('.html') && file !== 'admin.html')
    .map((file) => [file.replace(/\.html$/, ''), resolve(root, file)]),
);

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, workspace, 'VITE_');
  return {
    root,
    envDir: workspace,
    publicDir: resolve(workspace, 'static'),
    base: './',
    plugins: [
      new CaseEditorPlugin(workspace).plugin(),
      ViteEjsPlugin({ siteName: env.VITE_SITE_NAME || 'Tunca Development' }),
      new PagesIndexPlugin().plugin(),
      new PardusStaticPlugin(workspace).plugin(),
    ],
    server: { host: '127.0.0.1' },
    preview: { host: '127.0.0.1' },
    build: {
      outDir: resolve(workspace, 'dist'),
      emptyOutDir: true,
      rollupOptions: { input },
    },
  };
});
