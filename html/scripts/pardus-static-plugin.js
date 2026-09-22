import { resolve } from 'node:path';
import sirv from 'sirv';

/** Keep the exported Next application outside Vite's HTML/SPA transformations. */
export class PardusStaticPlugin {
  constructor(workspace) {
    this.workspace = workspace;
  }

  mount(server, directory) {
    // dev mode reads the filesystem per request, including after export replacement.
    const serve = sirv(directory, { dev: true, extensions: ['html'], single: false });
    server.middlewares.use((request, response, next) => {
      const pathname = (request.url || '').split('?')[0];
      if (!['/pardus', '/simple'].some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) return next();
      serve(request, response, () => {
        response.statusCode = 404;
        response.setHeader('Content-Type', 'text/plain; charset=utf-8');
        response.end('Static experience page not found. Run pnpm build from html to regenerate the export.');
      });
    });
  }

  plugin() {
    return {
      name: 'pardus-static-export',
      configureServer: (server) => this.mount(server, resolve(this.workspace, 'static')),
      configurePreviewServer: (server) => this.mount(server, resolve(this.workspace, 'dist')),
    };
  }
}
