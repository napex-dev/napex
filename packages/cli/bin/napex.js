#!/usr/bin/env node
// The `napex` command of the packed package (docs/explanation/design/distribution.md): starts the CLI with the flags bin/napex gives it in a
// clone, on any system. It runs on an old Node too, to say which versions work, so keep it plain.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const OLDEST = 24;
if (Number(process.versions.node.split('.')[0]) < OLDEST) {
  console.error(`napex: Node.js ${OLDEST} or newer is needed, and this is ${process.versions.node}`);
  process.exit(1);
}

const src = (file) => new URL(`../src/${file}`, import.meta.url);
// The main thread's call stack is set when Node starts (Apex allows 1,000 nested calls), so Node is started again.
const args = ['--stack-size=4000', '--import', src('preload.mjs').href, fileURLToPath(src('main.js')), ...process.argv.slice(2)];

if (process.platform !== 'win32' && process.execve) {
  // The CLI takes this process's place: a signal reaches it once, and its ending is this command's.
  process.removeAllListeners('warning'); // Node calls execve experimental.
  process.execve(process.execPath, [process.execPath, ...args]);
} else {
  // Windows cannot, so the CLI is a child. Ctrl-C there is an event of the console, which the child gets itself:
  // passing it on would end it, and `napex preview` before it has closed.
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
