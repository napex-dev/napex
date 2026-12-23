// One preview per project: the running one leaves its port in the project's cache folder, and a second command asks it who it is.

import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { projectCacheDir } from '@napex/project';

export interface Running {
  url: string;
  /** What the running preview was started with: seed folder and project flags. */
  setup: string;
}

const lockFile = (root: string) => join(projectCacheDir(root), 'preview.json');

export function writeRunning(root: string, port: number): () => void {
  const file = lockFile(root);
  mkdirSync(projectCacheDir(root), { recursive: true });
  writeFileSync(file, JSON.stringify({ port, pid: process.pid }));
  return () => {
    try {
      if (JSON.parse(readFileSync(file, 'utf8')).pid === process.pid) rmSync(file);
    } catch {
      // Gone already.
    }
  };
}

/** The preview of the project that answers now, if any: a lock a killed one left behind answers nothing. */
export async function findRunning(root: string): Promise<Running | undefined> {
  try {
    const { port } = JSON.parse(readFileSync(lockFile(root), 'utf8')) as { port: number };
    const url = `http://127.0.0.1:${port}`;
    const identity = (await (await fetch(`${url}/api/ping`, { signal: AbortSignal.timeout(1000) })).json()) as { root?: string; setup?: string };
    return identity.root === root ? { url, setup: identity.setup ?? '' } : undefined;
  } catch {
    return undefined;
  }
}
