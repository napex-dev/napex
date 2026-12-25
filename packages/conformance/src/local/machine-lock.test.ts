import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { withMachineLock } from './machine-lock.ts';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'napex-lock-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

async function holding(key: string) {
  const module = pathToFileURL(join(import.meta.dirname, 'machine-lock.ts')).href;
  const script = `
    const { withMachineLock } = await import(${JSON.stringify(module)});
    await withMachineLock(${JSON.stringify(key)}, () => new Promise((done) => { console.log('held'); setInterval(() => done, 1000); }), { dir: ${JSON.stringify(dir)} });
  `;
  const child = spawn(process.execPath, ['--input-type=module', '-e', script], { stdio: ['ignore', 'pipe', 'inherit'] });
  await once(child.stdout, 'data');
  return child;
}

describe('withMachineLock', () => {
  const run = (key: string, work: () => unknown, onWait?: (holder: unknown) => void) => withMachineLock(key, work, { dir, pollMs: 5, onWait });

  it('makes a second holder of a key wait for the first, and says who it waits for', async () => {
    const events: unknown[] = [];
    let finish!: () => void;
    const first = run('a', () => new Promise<void>((done) => (finish = done)).then(() => events.push('first ends')));
    const second = run('a', () => events.push('second starts'), (holder) => events.push(holder));
    await delay(50);
    expect(events).toEqual([{ pid: process.pid, cwd: process.cwd() }]);
    finish();
    await Promise.all([first, second]);
    expect(events.slice(1)).toEqual(['first ends', 'second starts']);
  });

  it('does not make another key wait', async () => {
    await run('a', () => run('b', () => undefined, () => expect.unreachable()));
  });

  it('is free again after work that threw', async () => {
    await expect(run('a', () => Promise.reject(new Error('boom')))).rejects.toThrow('boom');
    expect(await run('a', () => 'next', () => expect.unreachable())).toBe('next');
  });

  it('waits for another process, and not for one that died holding it', async () => {
    const child = await holding('a');
    let waitedFor: unknown;
    const mine = run('a', () => 'mine', (holder) => (waitedFor = holder));
    await delay(50);
    expect(waitedFor).toMatchObject({ pid: child.pid });
    child.kill('SIGKILL');
    expect(await mine).toBe('mine');
  });
});
