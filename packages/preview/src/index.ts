// The public surface of @napex/preview: starts a preview server over a live org, and finds the one already running.

import { join } from 'node:path';
import { projectCacheDir, type OpenedProject } from '@napex/project';
import type { Logged } from './log.ts';
import type { PreviewOrg } from './org.ts';
import { prepare, type Prepared } from './prepare.ts';
import { writeRunning } from './running.ts';
import { listen } from './server.ts';
import { previewSession } from './session.ts';
import { sockets } from './sockets.ts';
import type { ComponentState } from './state-url.ts';
import { watchStates } from './states.ts';
import { watchSources } from './watch.ts';

export type { CompileProblem } from './compile.ts';
export { buildInterface } from './interface.ts';
export type { LogEntry, Logged } from './log.ts';
export { inlineOrg, type PreviewOrg } from './org.ts';
export type { Prepared } from './prepare.ts';
export { findRunning, type Running } from './running.ts';
export { componentUrl, type ComponentState } from './state-url.ts';
export { userOf } from './scenario.ts';
export type { Mock, StateDef } from './states.ts';
export { workerOrg, type OrgSource, type OrgTimes } from './workerorg.ts';

const DEFAULT_PORT = 3377;

export interface PreviewOptions {
  /** Opens the project; called again when its metadata changes. */
  open: () => OpenedProject;
  /** Closed with the preview. */
  org: PreviewOrg;
  /** 0 or nothing: the usual port, or any free one when it is taken. */
  port?: number;
  /** What the preview was started with, for a second command to compare. */
  setup?: string;
  onEntry?: (entry: Logged) => void;
}

export interface Preview {
  url: string;
  components: string[];
  /** Whether a component can be shown in this state, and what is wrong with it. */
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
  await session.modules.ready;
  const serve = (on: number) => listen({ session, sockets: push, identity: { root: opened.base, setup }, port: on });
  // The same port every time when it is free, so an open page finds the next preview.
  const server = await (port
    ? serve(port)
    : serve(DEFAULT_PORT).catch((err: NodeJS.ErrnoException) => {
        if (err.code !== 'EADDRINUSE') throw err;
        return serve(0);
      }));
  const unwatch = watchSources(session.roots, session.changed, (err) => void session.log.add({ type: 'console', level: 'error', message: `preview server, watching the source: ${err.message}` }));
  const unwatchStates = watchStates(opened.base, session.statesChanged);
  const unlock = writeRunning(opened.base, server.port);
  return {
    url: `http://127.0.0.1:${server.port}`,
    components: [...session.components().values()].filter((c) => c.visual).map((c) => c.name),
    prepare: (name, state) => prepare(session, name, state),
    async close() {
      unwatch();
      unwatchStates();
      unlock();
      session.dispose();
      await org.close();
      await server.close();
    },
  };
}
