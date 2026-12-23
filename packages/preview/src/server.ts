// The preview's HTTP server: binds to this machine only, refuses foreign hosts and origins, and routes pages, modules, files and the API.

import { createReadStream, existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { createRequire } from 'node:module';
import { basename, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CallRequest } from './answers.ts';
import { CompileError } from './compile.ts';
import { interfaceDir } from './interface.ts';
import type { LogEntry } from './log.ts';
import { clientDir, segments } from './modules.ts';
import { packageDir, slds2Dir } from './packages.ts';
import { framePage, interfacePage } from './pages.ts';
import { prepare } from './prepare.ts';
import { propsOf } from './props.ts';
import { resourceBytes } from './resources.ts';
import type { Session } from './session.ts';
import type { Sockets } from './sockets.ts';
import { changeDraft, saveState, scenarioView } from './stateapi.ts';
import { readStates } from './states.ts';

const TYPES: Record<string, string> = {
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
};

/** The log entries a page may add; calls, jobs and compile problems are the server's own. */
const FROM_PAGE = new Set(['console', 'toast', 'gap', 'navigate', 'message']);

export interface ServerOptions {
  session: Session;
  sockets: Sockets;
  /** What another `napex preview` of the project learns from this one. */
  identity: Record<string, unknown>;
  port: number;
}

export async function listen({ session, sockets, identity, port }: ServerOptions) {
  const require = createRequire(import.meta.url);
  const engine: Record<string, string> = {
    'lwc.js': require.resolve('@lwc/engine-dom').replace(/index\.cjs$/, 'index.js'),
    'synthetic-shadow.js': require.resolve('@lwc/synthetic-shadow').replace(/index\.cjs$/, 'index.js'),
  };
  const slds = join(packageDir('@salesforce-ux/design-system')!, 'assets');
  const brand = fileURLToPath(new URL('../../../docs/assets/', import.meta.url));
  // SLDS 2 is under Salesforce's terms of use, not an open source licence, so it is served only when someone installed it.
  const slds2 = () => slds2Dir(session.project.base);
  let allowed: string[] = [];

  const foreign = (req: IncomingMessage): boolean => {
    const { host, origin } = req.headers;
    if (!host || !allowed.includes(host)) return true;
    if (origin !== undefined && !allowed.some((a) => origin === `http://${a}`)) return true;
    const site = req.headers['sec-fetch-site'];
    return (site === 'cross-site' || site === 'same-site') && req.headers['sec-fetch-mode'] !== 'navigate';
  };

  const send = (res: ServerResponse, status: number, type: string, body: string | Buffer, cache = 'no-store') => {
    res.writeHead(status, { 'content-type': type, 'cache-control': cache, 'x-content-type-options': 'nosniff', 'x-frame-options': 'SAMEORIGIN' });
    res.end(body);
  };
  const reply = (res: ServerResponse, value: unknown, status = 200) => send(res, status, 'application/json', JSON.stringify(value));

  const file = (res: ServerResponse, root: string, inside: string, cache = 'no-store') => {
    const path = resolve(root, inside);
    if (!path.startsWith(resolve(root) + sep) || !existsSync(path) || !statSync(path).isFile()) return reply(res, { error: 'not found' }, 404);
    res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream', 'cache-control': cache });
    createReadStream(path).pipe(res);
  };

  /** What the record picker offers as an object: the meta file's, the source's and the common ones. */
  const objectSuggestions = (own: string[]) => {
    const inSource = session.roots.flatMap((root) =>
      readdirSync(root, { recursive: true, withFileTypes: true }).flatMap((e) => (e.isDirectory() && basename(e.parentPath) === 'objects' ? [e.name] : [])),
    );
    return [...new Set([...own, ...inSource, 'Account', 'Contact', 'Opportunity', 'Case', 'Lead', 'Campaign', 'Contract', 'Order', 'Task', 'Event', 'User'])];
  };

  const info = (name: string) => {
    const component = session.components().get(name);
    if (!component) return undefined;
    const { dir: _, ...rest } = component;
    return { ...rest, ...propsOf(component), suggestions: objectSuggestions(component.objects), url: session.modules.urlOf(name), tag: `c-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`, slds2: !!slds2() };
  };

  async function body(req: IncomingMessage): Promise<any> {
    let text = '';
    for await (const chunk of req) {
      text += chunk;
      if (text.length > 5_000_000) throw new Error('request too large');
    }
    return JSON.parse(text);
  }

  async function api(req: IncomingMessage, res: ServerResponse, url: URL) {
    const route = url.pathname.slice('/api/'.length);
    if (req.method === 'POST') {
      if (!req.headers['content-type']?.startsWith('application/json')) return reply(res, { error: 'JSON only' }, 415);
      const data = await body(req);
      if (route === 'call') {
        const page = data.page && { component: String(data.page.component), search: String(data.page.search) };
        const request: CallRequest = data.adapter ? { adapter: String(data.adapter), args: data.args ?? {}, wire: !!data.wire, page } : { className: String(data.className), method: String(data.method), args: data.args ?? {}, wire: !!data.wire, page };
        return reply(res, await session.call(request));
      }
      if (route === 'draft') return reply(res, changeDraft(session, String(data.component), String(data.search), data.changes ?? {}));
      if (route === 'save') return reply(res, saveState(session, String(data.component), String(data.search), String(data.name), data.props ?? {}));
      if (route === 'stop') {
        session.org.stop(Number(data.run));
        return reply(res, {});
      }
      if (route === 'prepare') return reply(res, await prepare(session, String(data.name), data.state ?? {}));
      if (route === 'log') {
        if (FROM_PAGE.has(data.type)) session.log.add(data as LogEntry);
        return reply(res, {});
      }
      if (route === 'reset') {
        await session.reset();
        return reply(res, {});
      }
      return reply(res, { error: 'not found' }, 404);
    }
    if (route === 'ping') return reply(res, identity);
    if (route === 'state') return reply(res, { log: session.log.entries, problems: session.problems(), running: session.org.running ?? null });
    if (route === 'components') {
      const list = [...session.components().values()].map(({ name, label, description, visual, exposed, targets }) => ({ name, label, description, visual, exposed, targets, states: Object.keys(readStates(session.project.base, name).states) }));
      return reply(res, { project: session.project.base, components: list });
    }
    if (route === 'component') {
      const found = info(url.searchParams.get('name') ?? '');
      return found ? reply(res, found) : reply(res, { error: 'no such component' }, 404);
    }
    if (route === 'scenario') return reply(res, await scenarioView(session, url.searchParams.get('component') ?? '', url.searchParams.get('search') ?? ''));
    if (route === 'users') return reply(res, { ...(await session.org.userChoices()), calloutMocks: await session.org.calloutMocks() });
    if (route === 'records') {
      try {
        return reply(res, { records: await session.org.records(url.searchParams.get('sobject') ?? '', url.searchParams.get('search') || undefined, 20) });
      } catch (err) {
        return reply(res, { records: [], error: (err as Error).message });
      }
    }
    return reply(res, { error: 'not found' }, 404);
  }

  async function route(req: IncomingMessage, res: ServerResponse) {
    if (foreign(req)) return reply(res, { error: 'refused: this preview answers its own pages only' }, 403);
    const url = new URL(req.url!, 'http://preview');
    const path = url.pathname;
    const [, first = '', ...rest] = path.split('/');
    if (first === 'api') return api(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return reply(res, { error: 'not allowed' }, 405);
    const names = rest.length === 1 && rest[0] === '' ? [] : segments(rest);
    if (!names) return reply(res, { error: 'not found' }, 404);
    const inside = names.join('/');
    if (path === '/') return send(res, 200, TYPES['.html']!, interfacePage(`Preview · ${basename(session.project.base)}`));
    if (first === 'c') return send(res, 200, TYPES['.html']!, interfacePage(`${inside} · Preview`));
    if (first === 'ui') return file(res, interfaceDir, inside);
    if (first === 'frame') {
      const scenario = await scenarioView(session, inside, url.search);
      const boot = { name: inside, info: info(inside) ?? null, scenario, components: [...session.components().keys()], problems: session.problems(), slds: (url.searchParams.get('slds') === '2' ? 2 : 1) as 1 | 2 };
      if (req.method === 'GET') session.log.add({ type: 'load', message: `${inside} loaded` });
      return send(res, 200, TYPES['.html']!, framePage(boot, !!slds2()));
    }
    if (first === 'm') {
      try {
        const found = session.modules.serve(url);
        if (!found) return reply(res, { error: 'no such module' }, 404);
        return send(res, 200, TYPES['.js']!, found.code, found.immutable ? 'max-age=31536000, immutable' : 'no-store');
      } catch (err) {
        if (!(err instanceof CompileError)) throw err;
        return reply(res, err.problem, 500);
      }
    }
    if (first === 'engine' && Object.hasOwn(engine, inside)) return send(res, 200, TYPES['.js']!, readFileSync(engine[inside]!));
    if (first === 'client') return file(res, clientDir, inside);
    // The repo's own icon: napex is installed as a clone of it, so there is no second copy.
    if (path === '/icon.svg') return file(res, brand, 'icon.svg', 'max-age=86400');
    if (first === 'slds') return file(res, slds, inside, 'max-age=86400');
    // The stylesheets of SLDS name their fonts and images by `/assets/...`.
    if (first === 'assets') return file(res, slds, inside, 'max-age=86400');
    if (first === 'slds2' && slds2()) return file(res, slds2()!, inside, 'max-age=86400');
    if (first === 'resource') {
      const [name = '', ...within] = inside.split('/');
      const resource = session.facts().resource(name);
      const bytes = resource && resourceBytes(resource, within.join('/'));
      if (!bytes) return reply(res, { error: 'no such static resource' }, 404);
      return send(res, 200, TYPES[extname(within.at(-1) ?? resource!.path)] ?? 'application/octet-stream', bytes);
    }
    return reply(res, { error: 'not found' }, 404);
  }

  const server = createServer((req, res) => {
    route(req, res).catch((err) => {
      session.log.add({ type: 'console', level: 'error', message: `preview server: ${(err as Error).message}` });
      if (!res.headersSent) reply(res, { error: (err as Error).message }, 500);
      else res.end();
    });
  });
  server.on('upgrade', (req, socket) => {
    if (foreign(req) || req.url !== '/api/events') return void socket.destroy();
    sockets.accept(req, socket);
  });
  await new Promise<void>((done, failed) => {
    server.once('error', failed);
    server.listen(port, '127.0.0.1', () => done());
  });
  const address = server.address() as { port: number };
  allowed = [`127.0.0.1:${address.port}`, `localhost:${address.port}`];
  return {
    port: address.port,
    close: () =>
      new Promise<void>((done) => {
        sockets.close();
        server.closeAllConnections();
        server.close(() => done());
      }),
  };
}
