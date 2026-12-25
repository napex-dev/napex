// A lock by name for every process of one machine, across worktrees, that the system takes back from a holder that dies.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const LOCK_DIR = join(homedir(), '.cache', 'napex', 'locks');
const SQLITE_BUSY = 5;

export interface LockHolder {
  pid: number;
  cwd: string;
}

export interface LockOptions {
  dir?: string;
  pollMs?: number;
  onWait?: (holder: LockHolder | undefined) => void;
}

function tryLock(file: string): (() => void) | undefined {
  const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
  const db = new DatabaseSync(file);
  try {
    db.exec('BEGIN EXCLUSIVE');
  } catch (err) {
    db.close();
    if ((err as { errcode?: number }).errcode === SQLITE_BUSY) return undefined;
    throw err;
  }
  return () => db.close();
}

function holderIn(file: string): LockHolder | undefined {
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as LockHolder;
  } catch (error) {
    if (error instanceof SyntaxError || (error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}

export async function withFirstFreeLock<T>(keys: string[], work: (index: number) => T | Promise<T>, { dir = LOCK_DIR, pollMs = 250, onWait }: LockOptions = {}): Promise<T> {
  mkdirSync(dir, { recursive: true });
  const names = keys.map((key) => join(dir, key.replace(/[^\w.-]/g, '_')));
  const takeFree = () => {
    for (const [index, name] of names.entries()) {
      const release = tryLock(`${name}.lock`);
      if (release) return { index, name, release };
    }
    return undefined;
  };
  let taken = takeFree();
  if (!taken) onWait?.(holderIn(`${names[0]}.holder`));
  while (!taken) {
    await delay(pollMs);
    taken = takeFree();
  }
  try {
    writeFileSync(`${taken.name}.holder`, JSON.stringify({ pid: process.pid, cwd: process.cwd() }));
    return await work(taken.index);
  } finally {
    taken.release();
  }
}

export function withMachineLock<T>(key: string, work: () => T | Promise<T>, options?: LockOptions): Promise<T> {
  return withFirstFreeLock([key], work, options);
}
