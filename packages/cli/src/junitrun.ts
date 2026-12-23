// What `napex test` does for --junit (docs/explanation/design/distribution.md): reads the flag and writes the report of the classes that ran, or of why none did.

import { splitArgv } from './flags.ts';
import { CliError, type Invocation } from './invocation.ts';
import { junitErrorText, junitText } from './junit.ts';
import { reportFileOf, writeReportFile } from './reportfile.ts';
import type { ClassResult } from './testrun.ts';

/** The JUnit file of one run. */
export interface Junit {
  /** False when the run fails because the file cannot be written. */
  write(results: readonly ClassResult[]): boolean;
  /** For a run that stops: the file says why, so a CI system reads no older run. Does nothing once results are written. */
  stopped(reason: string): void;
}

/** The JUnit file a command line asks for. Throws on flags that cannot go together, before any work. */
export function junitRequest(inv: Invocation): Junit | undefined {
  const file = reportFileOf(inv, '--junit');
  if (!file) return undefined;
  if (inv.has('--census')) throw new CliError('--junit does not go with --census: a census is a report, not a verdict');
  let written = false;
  const put = (text: string): boolean => {
    written = true;
    return writeReportFile(inv, '--junit', file, text);
  };
  return {
    write: (results) => put(junitText(results, { allowGaps: inv.has('--allow-gaps') })),
    stopped: (reason) => {
      if (!written) put(junitErrorText(reason));
    },
  };
}

/** The report of a run whose command line or .napexrc was refused, so that there is no invocation to read the flag from. */
export function junitOfRefused(argv: string[], reason: string): void {
  const file = splitArgv(argv).given.get('--junit');
  // The note goes to stderr: whether --json was asked for is part of what was not read.
  if (file) writeReportFile({ cwd: process.cwd(), json: true }, '--junit', file, junitErrorText(reason));
}
