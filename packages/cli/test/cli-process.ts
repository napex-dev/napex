// What the CLI tests share: how they start the CLI, and a writer of the files of a project they start it in.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NODE_FLAGS } from '../src/testpool.ts';

/** The launcher of an installed napex: the file its package.json names as `napex`. */
const launcherOf = (installed: string): string => resolve(installed, (JSON.parse(readFileSync(join(installed, 'package.json'), 'utf8')) as { bin: { napex: string } }).bin.napex);

/** NAPEX_CLI, the folder of an installed napex, has the tests start that one instead of the source. */
const installedFolder = process.env.NAPEX_CLI;

/** The CLI's entry file, run with node in a project folder. */
export const main = installedFolder ? launcherOf(installedFolder) : fileURLToPath(new URL('../src/main.ts', import.meta.url));

/** What `node` is started with to run the CLI, before the CLI's own arguments: the source, or the install in `installed`. */
export const cliArgs = (installed = installedFolder): string[] => (installed ? [launcherOf(installed)] : ['--stack-size=4000', ...NODE_FLAGS, main]);

/** Writes a file below a project folder, making the folders it needs. */
export const put = (dir: string, path: string, body: string): void => {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), body);
};
