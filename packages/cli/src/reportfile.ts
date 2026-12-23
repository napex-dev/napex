// Writing a report file a flag of `napex test` names (--lcov, --junit): from the working folder, its missing folders created.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import pc from 'picocolors';
import { sym } from './format.ts';
import { CliError, type Invocation } from './invocation.ts';

/** The file the flag names; undefined when the command line does not name the flag. */
export function reportFileOf(inv: Invocation, flag: string): string | undefined {
  if (!inv.has(flag)) return undefined;
  const file = inv.value(flag);
  if (!file) throw new CliError(`${flag} needs a file`);
  return file;
}

/** False, after saying why, when the file cannot be written. With --json stdout holds only the JSON, so the note is told on stderr. */
export function writeReportFile(inv: Pick<Invocation, 'cwd' | 'json'>, flag: string, file: string, text: string): boolean {
  try {
    const path = resolve(inv.cwd, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  } catch (err) {
    console.error(` ${sym.fail} ${flag}: ${(err as Error).message}`);
    return false;
  }
  (inv.json ? console.error : console.log)(pc.dim(` wrote ${file}`));
  return true;
}
