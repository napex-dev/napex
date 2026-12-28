// The worker threads of `napex test --jobs`: started before the classes to run are known, so they open the project while the main thread does.

import { availableParallelism, totalmem } from 'node:os';
import { extname } from 'node:path';
import { Worker } from 'node:worker_threads';
import type { ClassResult } from './results.ts';
import { takeFreeLock } from '../open/index.ts';
import { openSession, type Session, type SessionOptions } from './session.ts';

const WORKER_HEAP_MB = 1536;

const SLOTS = Array.from({ length: Math.max(1, Math.floor(availableParallelism() / 2)) }, (_, i) => `worker-${i}`);

const UNWRITABLE = new Set<string | undefined>(['EACCES', 'EPERM', 'EROFS', 'ENOENT', 'ENOTDIR', 'ERR_SQLITE_ERROR']);

function takeSlot(): (() => void) | undefined {
  try {
    return takeFreeLock(SLOTS);
  } catch (err) {
    if (!UNWRITABLE.has((err as NodeJS.ErrnoException).code)) throw err;
    return () => {};
  }
}

export const defaultJobs = () => Math.max(1, Math.min(Math.ceil(availableParallelism() / 2), Math.floor(totalmem() / 2 / (WORKER_HEAP_MB * 1024 * 1024))));

export interface WorkerPool {
  run(targets: string[], onResult: (r: ClassResult) => void, onStart?: (target: string) => void): Promise<ClassResult[]>;
  close(): void;
}

const crash = (target: string, message: string): ClassResult => ({
  target,
  className: target,
  status: 'crash',
  methods: [],
  compileProblem: null,
  error: { message, frames: [] },
  ms: 0,
});

export function startPool(opts: SessionOptions, size: number, slot: () => (() => void) | undefined = takeSlot): WorkerPool {
  let queue: string[] | undefined;
  let record: (r: ClassResult) => void = () => {};
  let started: (target: string) => void = () => {};
  let failure: Error | undefined;
  let live = 0;
  let settle: { resolve: () => void; reject: (e: Error) => void } | undefined;
  const waiting: (() => void)[] = [];
  const all = new Set<Worker>();
  const starting = new Set<Worker>();
  const fail = (e: Error) => {
    failure ??= e;
    queue = [];
    for (const w of all) void w.terminate();
    settle?.reject(failure);
  };

  const spawn = (release: () => void = () => {}, fromTheQuickEnd = false) => {
    const w = new Worker(new URL(`./worker${extname(import.meta.url)}`, import.meta.url), {
      workerData: opts,
      resourceLimits: { stackSizeMb: 256, maxOldGenerationSizeMb: WORKER_HEAP_MB },
    });
    live++;
    all.add(w);
    let current: string | undefined;
    let ready = false;
    starting.add(w);
    const next = () => {
      if (!queue) return void waiting.push(next);
      current = fromTheQuickEnd ? queue.pop() : queue.shift();
      if (current === undefined) {
        for (const other of new Set([w, ...starting])) void other.terminate();
      } else {
        started(current);
        w.postMessage(current);
      }
    };
    w.on('message', (m: { ready: true } | { error: string } | { result: ClassResult }) => {
      if ('ready' in m) {
        ready = true;
        starting.delete(w);
        next();
      } else if ('error' in m) {
        fail(new Error(m.error));
        void w.terminate();
      } else {
        current = undefined;
        record(m.result);
        next();
        if (queue!.length > starting.size) grow();
      }
    });
    const gone = (reason: string) => {
      live--;
      all.delete(w);
      starting.delete(w);
      if (current !== undefined) {
        record(crash(current, reason));
        current = undefined;
        if (queue?.length) return spawn(release, fromTheQuickEnd);
      } else if (!ready && (!queue || queue.length)) fail(new Error(reason));
      release();
      if (live === 0) settle?.resolve();
    };
    let exited = false;
    w.on('error', (e: Error) => {
      if (exited) return;
      exited = true;
      gone(`worker died: ${e.message}`);
    });
    w.on('exit', (code) => {
      if (exited) return;
      exited = true;
      gone(code === 0 ? 'worker ended' : `worker exited with code ${code}`);
    });
  };
  const grow = (): boolean => {
    const release = live < size ? slot() : undefined;
    if (release) spawn(release, all.size === 0);
    return !!release;
  };
  while (grow());
  if (live === 0) spawn(undefined, true);

  return {
    async run(targets, onResult, onStart = () => {}) {
      const results: ClassResult[] = [];
      started = onStart;
      record = (r) => {
        results.push(r);
        onResult(r);
      };
      await new Promise<void>((resolve, reject) => {
        settle = { resolve, reject };
        if (failure) return reject(failure);
        queue = [...targets];
        for (const next of waiting.splice(0)) next();
        if (live === 0) resolve();
      });
      return results;
    },
    close() {
      queue = [];
      for (const w of all) void w.terminate();
    },
  };
}

export async function runTargets(
  opts: SessionOptions,
  targets: string[],
  jobs: number,
  onResult: (r: ClassResult) => void,
  session?: Session,
  pool?: WorkerPool,
  onStart: (target: string) => void = () => {},
): Promise<ClassResult[]> {
  const workers = Math.min(jobs, targets.length);
  if (workers <= 1) {
    pool?.close();
    const results: ClassResult[] = [];
    const s = session ?? openSession(opts);
    for (const t of targets) {
      onStart(t);
      const r = s.run(t);
      results.push(r);
      onResult(r);
    }
    return results;
  }
  return (pool ?? startPool(opts, workers)).run(targets, onResult, onStart);
}
