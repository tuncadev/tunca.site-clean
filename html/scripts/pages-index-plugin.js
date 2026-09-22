import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** Builds the page index after Vite has written every HTML entry. */
export class PagesIndexPlugin {
  escape(value) {
    return value.replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[character]);
  }

  plugin() {
    let outputDirectory;
    return {
      name: 'tunca-pages-index',
      apply: 'build',
      configResolved(config) {
        outputDirectory = resolve(config.root, config.build.outDir);
      },
      closeBundle: () => {
        const links = readdirSync(outputDirectory)
          .filter((file) => file.endsWith('.html') && file !== 'pages.html')
          .sort()
          .map((file) => {
            const source = readFileSync(resolve(outputDirectory, file), 'utf8');
            const title = source.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] || this.escape(file);
            return `<li><a href="./${this.escape(encodeURI(file))}">${title}</a></li>`;
          }).join('');
        writeFileSync(resolve(outputDirectory, 'pages.html'),
          `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tunca HTML pages</title></head><body><main><h1>Tunca HTML pages</h1><ul>${links}</ul></main></body></html>`,
        );
        console.log('Generated dist/pages.html from completed HTML output.');
      },
    };
  }
}
