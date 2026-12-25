// Writing a report file a flag of `napex test` names (--lcov, --junit): from the working folder, its missing folders created.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import pc from 'picocolors';
import { sym } from '../../format.ts';
import { CliError, type Invocation } from '../../invocation.ts';

export function reportFileOf(inv: Invocation, flag: string): string | undefined {
  if (!inv.has(flag)) return undefined;
  const file = inv.value(flag);
  if (!file) throw new CliError(`${flag} needs a file`);
  return file;
}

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
