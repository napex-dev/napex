// The preview's own interface, built from packages/preview/ui to packages/preview/dist. A clone builds it when it is missing or older than its source; the npm package holds it built (docs/explanation/design/preview.md).

import { execFile } from 'node:child_process';
import { existsSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const here = fileURLToPath(new URL('..', import.meta.url));
const source = join(here, 'ui');
export const interfaceDir = join(here, 'dist');

/** When the source last changed. A folder counts too: its time is that of a file added or removed. */
function changedAt(): number {
  const paths = [source, ...readdirSync(source, { recursive: true }).map((path) => join(source, String(path))), join(here, 'package.json'), join(here, 'src/client/values.js')];
  return Math.max(...paths.map((path) => statSync(path).mtimeMs));
}

/** Builds the interface when it has to be. Several commands may do so at once: each builds in a folder of its own and moves it into place. */
export async function buildInterface(): Promise<void> {
  if (!existsSync(source)) return;
  const built = join(interfaceDir, 'ui.js');
  if (existsSync(built) && statSync(built).mtimeMs >= changedAt()) return;
  let vite: string;
  try {
    vite = join(dirname(createRequire(import.meta.url).resolve('vite/package.json')), 'bin/vite.js');
  } catch {
    throw new Error("the preview's interface is not built, and what builds it is not installed: run npm install in the clone of Napex");
  }
  const made = `${interfaceDir}-${process.pid}`;
  const old = `${made}-old`;
  try {
    // Vite refuses a second build of a project at the same time, for the sake of a folder these do not share.
    await promisify(execFile)(process.execPath, [vite, 'build', '--bypass-lock', '--config', join(source, 'vite.config.ts'), '--outDir', made, '--logLevel', 'error'], { cwd: source });
    try {
      if (existsSync(interfaceDir)) renameSync(interfaceDir, old);
      renameSync(made, interfaceDir);
    } catch (err) {
      // Another command moved its own into place first.
      if (!existsSync(built)) throw err;
    }
  } finally {
    rmSync(made, { recursive: true, force: true });
    rmSync(old, { recursive: true, force: true });
  }
}
