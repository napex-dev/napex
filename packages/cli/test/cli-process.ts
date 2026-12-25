// What the tests of the real process share: the command that starts the CLI, a clone's or an install's, and a writer of the files of a project.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const launcherOf = (installed: string): string => resolve(installed, (JSON.parse(readFileSync(join(installed, 'package.json'), 'utf8')) as { bin: { napex: string } }).bin.napex);

const installedFolder = process.env.NAPEX_CLI;

const main = installedFolder ? launcherOf(installedFolder) : fileURLToPath(new URL('../src/main.ts', import.meta.url));

export const cliArgs = (installed = installedFolder): string[] => (installed ? [launcherOf(installed)] : ['--stack-size=4000', '--import', new URL('../src/preload.mjs', import.meta.url).href, main]);

export const put = (dir: string, path: string, body: string): void => {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), body);
};
