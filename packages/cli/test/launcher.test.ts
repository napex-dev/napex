// The launcher of the packed package (bin/napex.js): a signal reaches the CLI once, and the CLI's ending is the launcher's.

import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { copyFileSync, mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { put } from './cli-process.ts';

/** Stands in for the CLI: says who it is, then counts the signals it gets for a while, or ends as asked. */
const CLI = `
const [how, value] = process.argv.slice(2);
if (how === 'exit') process.exit(Number(value));
let interrupts = 0;
if (how === 'count') process.on('SIGINT', () => interrupts++);
console.log(process.pid);
setTimeout(() => { console.log('interrupts ' + interrupts); process.exit(0); }, how === 'count' ? 1000 : 10000);
`;

/** The launcher beside a stand-in for the CLI, laid out as in the package. */
function packageWith(cli: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'napex-launcher-'));
  put(dir, 'package.json', '{ "type": "module" }');
  put(dir, 'src/preload.mjs', '');
  put(dir, 'src/main.js', cli);
  mkdirSync(join(dir, 'bin'));
  copyFileSync(fileURLToPath(new URL('../bin/napex.js', import.meta.url)), join(dir, 'bin/napex.js'));
  return join(dir, 'bin/napex.js');
}

const launcher = packageWith(CLI);

/** Starts the launcher as a terminal does, in a process group of its own, and waits for the CLI to be up. */
async function start(how: string) {
  const child = spawn(process.execPath, [launcher, how], { stdio: ['pipe', 'pipe', 'inherit'], detached: true });
  const exit = once(child, 'exit') as Promise<[number | null, NodeJS.Signals | null]>;
  const lines = createInterface({ input: child.stdout! })[Symbol.asyncIterator]();
  const cliPid = Number((await lines.next()).value);
  return { child, cliPid, exit, next: async () => (await lines.next()).value as string | undefined };
}

describe('the launcher', () => {
  it('ends with the exit code of the CLI', async () => {
    const child = spawn(process.execPath, [launcher, 'exit', '3'], { stdio: 'ignore' });
    expect(await once(child, 'exit')).toEqual([3, null]);
  });

  // Windows has no signals: Ctrl-C is an event of the console, which reaches every process in it.
  describe.skipIf(process.platform === 'win32')('on a signal (skipped on Windows, which has none)', () => {
    it('is the process of the CLI, so a signal sent to it alone is not swallowed, with a terminal or without', async () => {
      const run = await start('wait');
      expect(run.cliPid).toBe(run.child.pid);
      run.child.kill('SIGINT');
      expect(await run.exit).toEqual([null, 'SIGINT']);
    });

    it('lets Ctrl-C, which reaches the whole process group, interrupt the CLI once when stdin is redirected', async () => {
      const run = await start('count');
      process.kill(-run.child.pid!, 'SIGINT');
      expect(await run.next()).toBe('interrupts 1');
      expect(await run.exit).toEqual([0, null]);
    });

    it.each(['SIGTERM', 'SIGHUP'] as const)('ends the CLI on %s', async (signal) => {
      const run = await start('wait');
      run.child.kill(signal);
      expect(await run.exit).toEqual([null, signal]);
    });
  });
});
