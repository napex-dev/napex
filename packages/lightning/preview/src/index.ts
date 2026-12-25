// The public surface of @napex/lightning-preview: starts a preview server over a live org, and finds the one already running.

import { join } from 'node:path';
import { projectCacheDir, type OpenedProject } from '@napex/project';
import type { PreviewOrg } from './org/index.ts';
import { listen, sockets, watchSources, writeRunning } from './server/index.ts';
import { prepare, previewSession, type Logged, type Prepared } from './session/index.ts';
import { watchStates, type ComponentState } from './states/index.ts';

export { inlineOrg, workerOrg } from './org/index.ts';
export { buildInterface, findRunning } from './server/index.ts';
export type { Logged, Prepared } from './session/index.ts';
export { componentUrl, type ComponentState } from './states/index.ts';
const DEFAULT_PORT = 3377;

export interface PreviewOptions {
  /** Opens the project; called again when its metadata changes. */
  open: () => OpenedProject;
  /** Closed with the preview. */
  org: PreviewOrg;
  port?: number;
  setup?: string;
  onEntry?: (entry: Logged) => void;
}

export interface Preview {
  url: string;
  components: string[];
  prepare(name: string, state: ComponentState): Promise<Prepared>;
  close(): Promise<void>;
}

export async function startPreview({ open, org, port = 0, setup = '', onEntry }: PreviewOptions): Promise<Preview> {
  const push = sockets();
  const opened = open();
  let first: OpenedProject | undefined = opened;
  const session = previewSession({
    open: () => {
      const project = first ?? open();
      first = undefined;
      return project;
    },
    org,
    cacheDir: join(projectCacheDir(opened.base), 'preview-base'),
    push: push.send,
    onEntry,
  });
  await session.source.modules.ready;
  const serve = (on: number) => listen({ session, sockets: push, identity: { root: opened.base, setup }, port: on });
  const server = await (port
    ? serve(port)
    : serve(DEFAULT_PORT).catch((err: NodeJS.ErrnoException) => {
        if (err.code !== 'EADDRINUSE') throw err;
        return serve(0);
      }));
  const unwatch = watchSources(session.source.roots, session.changed, (err) => void session.log.add({ type: 'console', level: 'error', message: `preview server, watching the source: ${err.message}` }));
  const unwatchStates = watchStates(opened.base, session.statesChanged);
  const unlock = writeRunning(opened.base, server.port);
  return {
    url: `http://127.0.0.1:${server.port}`,
    components: [...session.source.components().values()].filter((c) => c.visual).map((c) => c.name),
    prepare: (name, state) => prepare(session, name, state),
    async close() {
      unwatch();
      unwatchStates();
      unlock();
      session.calls.dispose();
      await org.close();
      await server.close();
    },
  };
}
