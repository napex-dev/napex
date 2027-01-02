// Checking many cases: a large check is shared among worker threads in chunks of one folder, whose classes a thread then loads once. The outcomes come in the order of the cases.

import { availableParallelism } from 'node:os';
import { dirname, extname } from 'node:path';
import { Worker } from 'node:worker_threads';
import type { Case, Outcome } from '../case.ts';
import { checkCase } from '../kinds.ts';

const WORTH_THREADS = 200;
const CHUNK = 40;
const MOST_THREADS = 6;

const threadsFor = (cases: Case[]): number => (cases.length < WORTH_THREADS ? 1 : Math.min(MOST_THREADS, Math.ceil(availableParallelism() / 2)));

export function chunksOf(cases: Case[], most = CHUNK): Case[][] {
  const chunks: Case[][] = [];
  for (const c of cases) {
    const last = chunks.at(-1);
    if (last && last.length < most && dirname(last[0]!.path) === dirname(c.path)) last.push(c);
    else chunks.push([c]);
  }
  return chunks;
}

export async function checkCases(cases: Case[], threads = threadsFor(cases)): Promise<Outcome[]> {
  if (threads <= 1) return cases.map(checkCase);
  const chunks = chunksOf(cases);
  const outcomes: Outcome[][] = [];
  const next = chunks.keys();
  const checkIn = (worker: Worker) =>
    new Promise<void>((done, failed) => {
      let at: number | undefined;
      const send = () => {
        at = next.next().value;
        if (at === undefined) done();
        else worker.postMessage(chunks[at]);
      };
      worker.on('message', (checked: Outcome[]) => {
        outcomes[at!] = checked;
        send();
      });
      worker.on('error', failed);
      worker.on('exit', (code) => failed(new Error(`a check thread ended with code ${code}`)));
      send();
    });
  const workers = Array.from({ length: Math.min(threads, chunks.length) }, () => new Worker(new URL(`./check-worker${extname(import.meta.url)}`, import.meta.url), { resourceLimits: { stackSizeMb: 256 } }));
  try {
    await Promise.all(workers.map(checkIn));
  } finally {
    await Promise.all(workers.map((w) => w.terminate()));
  }
  return outcomes.flat();
}
