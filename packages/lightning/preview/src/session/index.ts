// What a running preview holds, and what a save, a reset and a state file do to it.

import { type OpenedProject } from '@napex/project';
import type { PreviewOrg, RunningApex } from '../org/index.ts';
import { statesProblem } from '../states/index.ts';
import { pageCalls, type Calls } from './calls.ts';
import { previewLog, type Logged, type PreviewLog } from './session-log.ts';
import { compileProblems, type Problems, type ShownProblem } from './problems.ts';
import { takeSave, type Change, type Hot } from './saves.ts';
import { previewSource, type Source } from './source.ts';

export type { LogEntry, Logged } from './session-log.ts';
export type { Change } from './saves.ts';
export { prepare, type Prepared } from './prepare.ts';

export type Push =
  | { type: 'log'; entry: Logged }
  | { type: 'problems'; problems: ShownProblem[] }
  | Hot
  | { type: 'restart' }
  | { type: 'wires' }
  | { type: 'states'; components: string[] }
  | { type: 'running'; running: RunningApex | null };

export interface SessionOptions {
  open: () => OpenedProject;
  org: PreviewOrg;
  cacheDir: string;
  push(message: Push): void;
  onEntry?(entry: Logged): void;
}

export interface Session {
  source: Source;
  problems: Problems;
  calls: Calls;
  log: PreviewLog;
  org: PreviewOrg;
  cacheDir: string;
  reset(): Promise<void>;
  changed(changes: Change[]): void;
  statesChanged(components: string[]): void;
}

export function previewSession({ open, org, cacheDir, push, onEntry }: SessionOptions): Session {
  const log = previewLog((entry) => {
    push({ type: 'log', entry });
    onEntry?.(entry);
  });
  const problems: Problems = compileProblems(() => source, log, (shown) => push({ type: 'problems', problems: shown }));
  const source = previewSource(open, cacheDir, problems.broken);
  const calls = pageCalls({ org, log, problems, base: () => source.project.base, cacheDir });

  org.listen({
    running(running) {
      push({ type: 'running', running: running ?? null });
      if (running) log.add({ type: 'running', run: running.run, message: `${running.what} is still running. Stop ends it and keeps the data from before it; it stops by itself after 60 seconds.` });
    },
    lost(message) {
      log.add({ type: 'reload', message });
      push({ type: 'wires' });
    },
    jobs(reports) {
      for (const job of reports) log.add({ type: 'job', ...job });
    },
  });

  function reload(metadata: boolean): void {
    try {
      if (metadata) source.reopen();
    } catch (err) {
      log.add({ type: 'compile', file: source.project.base, message: (err as Error).message });
    }
    if (org.running) org.stop(org.running.run, 'stopped because the code changed');
    calls.forgetUsers();
    void org.ask('reload').then(() => calls.runJobsSoon(0));
  }

  function apply(changes: Change[]): void {
    const { restart, hot, apex, metadata } = takeSave(changes, source, problems);
    const names = changes.map((c) => c.file.split(/[\\/]/).pop()).join(', ');
    if (apex || metadata) {
      reload(metadata);
      log.add({ type: 'reload', message: `reloaded after ${names}` });
    } else if (restart || hot.length) log.add({ type: 'reload', message: `${restart ? 'restarted' : 'updated'} after ${names}` });
    problems.saved(new Set(changes.map((c) => c.file)));
    if (restart) push({ type: 'restart' });
    else {
      for (const message of hot) push(message);
      if (apex || metadata) push({ type: 'wires' });
    }
  }

  return {
    source,
    problems,
    calls,
    log,
    org,
    cacheDir,
    async reset() {
      calls.dropJobTimer();
      if (org.running) org.stop(org.running.run, 'stopped by a reset of the data');
      await org.ask('reset');
      calls.forgetUsers();
      log.add({ type: 'reload', message: 'data reset to the seed data' });
      push({ type: 'restart' });
    },
    changed(changes) {
      try {
        apply(changes);
      } catch (err) {
        log.add({ type: 'console', level: 'error', message: `preview server, after a save: ${(err as Error).message}` });
      }
    },
    statesChanged(names) {
      for (const name of names) {
        const broken = statesProblem(source.project.base, name);
        if (broken) log.add({ type: 'compile', ...broken });
        else {
          log.add({ type: 'reload', message: `preview states of ${name} read again` });
          for (const warning of source.unimported(name)) log.add({ type: 'console', level: 'warn', message: warning });
        }
      }
      push({ type: 'states', components: names });
    },
  };
}
