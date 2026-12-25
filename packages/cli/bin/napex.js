#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const OLDEST = 24;
if (Number(process.versions.node.split('.')[0]) < OLDEST) {
  console.error(`napex: Node.js ${OLDEST} or newer is needed, and this is ${process.versions.node}`);
  process.exit(1);
}

const preload = new URL('../src/preload.mjs', import.meta.url);
const main = new URL('../src/main.js', import.meta.url);
const args = ['--stack-size=4000', '--import', preload.href, fileURLToPath(main), ...process.argv.slice(2)];

if (process.platform !== 'win32' && process.execve) {
  process.removeAllListeners('warning');
  process.execve(process.execPath, [process.execPath, ...args]);
} else {
  const cli = spawn(process.execPath, args, { stdio: 'inherit' });
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.on(signal, () => {
      if (signal !== 'SIGINT') cli.kill(signal);
    });
  }
  cli.on('error', (err) => {
    console.error(`napex: ${err.message}`);
    process.exit(1);
  });
  cli.on('exit', (code, signal) => {
    if (signal === null) process.exit(code);
    process.removeAllListeners(signal);
    process.kill(process.pid, signal);
  });
}
