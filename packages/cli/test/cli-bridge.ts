// The thread between a test and its warm CLI process: the test waits for it with Atomics.wait, so `runCli` returns its result as spawnSync does.

import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { workerData, type MessagePort } from 'node:worker_threads';
import type { CliRequest, CliResult } from './cli-server.ts';

const { port, signal, main, flags } = workerData as { port: MessagePort; signal: Int32Array; main: string; flags: string[] };

const server = fork(fileURLToPath(new URL('./cli-server.ts', import.meta.url)), [main], { execArgv: flags, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });

const answer = (message: CliResult | { died: string }) => {
  port.postMessage(message);
  Atomics.store(signal, 0, 1);
  Atomics.notify(signal, 0);
};

/** What the process wrote outside a command, which says why it ended. */
let stray = '';
server.stderr!.on('data', (chunk) => (stray += chunk));
server.on('message', (result) => answer(result as CliResult));
server.on('exit', (code, by) => answer({ died: `the warm CLI process ended (${by ?? code}): ${stray}` }));
port.on('message', (request: CliRequest) => server.send(request));
