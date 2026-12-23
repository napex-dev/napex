// What the CLI tests share: how they start the CLI, and a writer of the files of a project they start it in.

import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MessageChannel, Worker, receiveMessageOnPort, type MessagePort } from 'node:worker_threads';
import { NODE_FLAGS } from '../src/testpool.ts';
import type { CliRequest, CliResult } from './cli-server.ts';

/** The launcher of an installed napex: the file its package.json names as `napex`. */
const launcherOf = (installed: string): string => resolve(installed, (JSON.parse(readFileSync(join(installed, 'package.json'), 'utf8')) as { bin: { napex: string } }).bin.napex);

/** NAPEX_CLI, the folder of an installed napex, has the tests start that one instead of the source. */
const installedFolder = process.env.NAPEX_CLI;

/** The CLI's entry file, run with node in a project folder. */
export const main = installedFolder ? launcherOf(installedFolder) : fileURLToPath(new URL('../src/main.ts', import.meta.url));

/** What `node` is started with to run the CLI, before the CLI's own arguments: the source, or the install in `installed`. */
export const cliArgs = (installed = installedFolder): string[] => (installed ? [launcherOf(installed)] : ['--stack-size=4000', ...NODE_FLAGS, main]);

let warm: { port: MessagePort; signal: Int32Array } | undefined;

/** Starts this test file's warm CLI process, which ends with the file. */
function startWarm(): NonNullable<typeof warm> {
  const { port1, port2 } = new MessageChannel();
  const signal = new Int32Array(new SharedArrayBuffer(4));
  const bridge = new Worker(new URL('./cli-bridge.ts', import.meta.url), { workerData: { port: port2, signal, main, flags: ['--stack-size=4000', ...NODE_FLAGS] }, transferList: [port2], execArgv: [] });
  bridge.unref();
  port1.unref();
  return { port: port1, signal };
}

/**
 * Runs the CLI in a folder and gives its exit code and output. The command lines of one test file share a warm process,
 * as loading the source takes longer than most of them run. An install (NAPEX_CLI) is started for each, as a user starts it.
 */
export function runCli(cwd: string, args: string[], env: Record<string, string | undefined> = {}): CliResult {
  const request: CliRequest = { cwd, args, env: { ...process.env, ...env } };
  if (installedFolder) {
    const { status, stdout, stderr } = spawnSync(process.execPath, [...cliArgs(), ...args], { cwd, encoding: 'utf8', env: request.env });
    return { status: status ?? 1, stdout, stderr };
  }
  warm ??= startWarm();
  Atomics.store(warm.signal, 0, 0);
  warm.port.postMessage(request);
  if (Atomics.wait(warm.signal, 0, 0, 60_000) === 'timed-out') throw new Error(`napex ${args.join(' ')} did not finish`);
  const result = receiveMessageOnPort(warm.port)!.message as CliResult | { died: string };
  if ('died' in result) throw new Error(result.died);
  return result;
}

/** Writes a file below a project folder, making the folders it needs. */
export const put = (dir: string, path: string, body: string): void => {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), body);
};
