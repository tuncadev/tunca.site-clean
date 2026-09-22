import { spawn } from 'node:child_process';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { createCaseFile, listCaseSummaries, readCaseFile, isCaseFile, writeCaseFile } from './case-file.ts';

/** Local development API. No editor backend is included in the static export. */
export class CaseEditorPlugin {
  private building = false;
  private buildStatus = 'idle';
  private buildOutput = '';
  private writing = false;
  constructor(private workspace: string) {}

  private send(response: ServerResponse, status: number, data: unknown) {
    response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    response.end(JSON.stringify(data));
  }

  private async body(request: IncomingMessage) {
    if (!request.headers['content-type']?.startsWith('application/json')) throw new Error('Expected JSON.');
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of request) {
      size += chunk.length;
      if (size > 1024 * 1024) throw new Error('Request is too large.');
      chunks.push(Buffer.from(chunk));
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  }

  private rebuild() {
    this.building = true;
    this.buildStatus = 'building';
    this.buildOutput = '';
    const process = spawn('pnpm', ['build'], { cwd: this.workspace, stdio: ['ignore', 'pipe', 'pipe'] });
    const collect = (chunk: Buffer) => { this.buildOutput = (this.buildOutput + chunk.toString()).slice(-6000); };
    process.stdout.on('data', collect);
    process.stderr.on('data', collect);
    process.on('error', error => {
      this.buildStatus = 'failed'; this.buildOutput = error.message; this.building = false;
    });
    process.on('close', code => {
      this.buildStatus = code === 0 ? 'ready' : 'failed'; this.building = false;
    });
  }

  plugin(): Plugin {
    return {
      name: 'tunca-local-case-editor',
      apply: 'serve',
      configureServer: server => {
        server.middlewares.use(async (request, response, next) => {
          const pathname = (request.url ?? '').split('?')[0];
          if (pathname === '/admin' || pathname === '/admin/') {
            response.writeHead(302, { Location: '/admin.html' }); response.end(); return;
          }
          if (!pathname.startsWith('/api/admin/')) return next();
          const host = request.headers.host ?? '';
          if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) return this.send(response, 403, { error: 'Local editor only.' });
          const mutation = ['POST', 'PUT'].includes(request.method ?? '');
          if (mutation && request.headers.origin !== `http://${host}`) return this.send(response, 403, { error: 'Same-origin request required.' });
          if (mutation && (this.writing || this.building)) return this.send(response, 409, { error: 'A save or build is in progress. Please wait.' });
          if (mutation) this.writing = true;
          try {
            if (pathname === '/api/admin/rebuild' && request.method === 'GET') {
              return this.send(response, 200, { status: this.buildStatus, output: this.buildStatus === 'failed' ? this.buildOutput : '' });
            }
            if (pathname === '/api/admin/rebuild' && request.method === 'POST') {
              this.rebuild(); return this.send(response, 202, { status: 'building' });
            }
            if (pathname === '/api/admin/cases') {
              if (request.method === 'GET') return this.send(response, 200, { cases: await listCaseSummaries() });
              if (request.method === 'POST') {
                const body = await this.body(request);
                if (typeof body?.slug !== 'string' || typeof body?.title !== 'string' || !body.title.trim()) throw new Error('A slug and title are required.');
                return this.send(response, 201, { case: await createCaseFile(body.slug.trim(), body.title.trim()) });
              }
            }
            const match = pathname.match(/^\/api\/admin\/cases\/([a-z0-9]+(?:-[a-z0-9]+)*)$/);
            if (match) {
              if (request.method === 'GET') return this.send(response, 200, { case: await readCaseFile(match[1]) });
              if (request.method === 'PUT') {
                const data = await this.body(request);
                if (!isCaseFile(data, match[1])) throw new Error('Invalid case fields. Check categories, order and required content.');
                await writeCaseFile(match[1], data);
                return this.send(response, 200, { case: data });
              }
            }
            this.send(response, 404, { error: 'Unknown editor endpoint.' });
          } catch (error) {
            this.send(response, 400, { error: error instanceof Error ? error.message : 'Could not process request.' });
          } finally {
            if (mutation) this.writing = false;
          }
        });
      },
    };
  }
}
