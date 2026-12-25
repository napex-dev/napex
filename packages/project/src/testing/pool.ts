// The worker threads of `napex test --jobs`: started before the classes to run are known, so they open the project while the main thread does.

import { availableParallelism, totalmem } from 'node:os';
import { extname } from 'node:path';
import { Worker } from 'node:worker_threads';
import type { ClassResult } from './results.ts';
import { openSession, type Session, type SessionOptions } from './session.ts';

const WORKER_HEAP_MB = 1536;

export const defaultJobs = () => Math.max(1, Math.min(Math.ceil(availableParallelism() / 2), Math.floor(totalmem() / 2 / (WORKER_HEAP_MB * 1024 * 1024))));

export interface WorkerPool {
  run(targets: string[], onResult: (r: ClassResult) => void): Promise<ClassResult[]>;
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

export function startPool(opts: SessionOptions, size: number): WorkerPool {
  let queue: string[] | undefined;
  let record: (r: ClassResult) => void = () => {};
  let failure: Error | undefined;
  let live = 0;
  let settle: { resolve: () => void; reject: (e: Error) => void } | undefined;
  const waiting: (() => void)[] = [];
  const all = new Set<Worker>();
  const fail = (e: Error) => {
    failure ??= e;
    queue = [];
    for (const w of all) void w.terminate();
    settle?.reject(failure);
  };

  const spawn = () => {
    const w = new Worker(new URL(`./worker${extname(import.meta.url)}`, import.meta.url), {
      workerData: opts,
      resourceLimits: { stackSizeMb: 256, maxOldGenerationSizeMb: WORKER_HEAP_MB },
    });
    live++;
    all.add(w);
    let current: string | undefined;
    let ready = false;
    const next = () => {
      if (!queue) return void waiting.push(next);
      current = queue.shift();
      if (current === undefined) void w.terminate();
      else w.postMessage(current);
    };
    w.on('message', (m: { ready: true } | { error: string } | { result: ClassResult }) => {
      if ('ready' in m) {
        ready = true;
        next();
      } else if ('error' in m) {
        fail(new Error(m.error));
        void w.terminate();
      } else {
        current = undefined;
        record(m.result);
        next();
      }
    });
    const gone = (reason: string) => {
      live--;
      all.delete(w);
      if (current !== undefined) {
        record(crash(current, reason));
        current = undefined;
        if (queue?.length) spawn();
      } else if (!ready && (!queue || queue.length)) fail(new Error(reason));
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
  for (let i = 0; i < size; i++) spawn();

  return {
    async run(targets, onResult) {
      const results: ClassResult[] = [];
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
): Promise<ClassResult[]> {
  const workers = Math.min(jobs, targets.length);
  if (workers <= 1) {
    pool?.close();
    const results: ClassResult[] = [];
    const s = session ?? openSession(opts);
    for (const t of targets) {
      const r = s.run(t);
      results.push(r);
      onResult(r);
    }
    return results;
  }
  return (pool ?? startPool(opts, workers)).run(targets, onResult);
}
