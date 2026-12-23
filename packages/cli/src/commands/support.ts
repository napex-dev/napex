// What `run` and `test` of one script or class share: opening the project, the seed folder and the run's warnings.

import pc from 'picocolors';
import { readOrgData, type OpenedProject } from '@napex/project';
import type { SeedRecord } from '@napex/plugin-api';
import { SeedError } from '@napex/stdlib';
import { CliError, type Invocation } from '../invocation.ts';
import { sym } from '../format.ts';
import { projectFor } from '../testrun.ts';

/** What the run's saves warned about, each once; printed after the run unless the output is JSON. */
export interface RunWarnings {
  warn(message: string): void;
  print(more?: Iterable<string>): void;
}

export function warningsOf(inv: Invocation): RunWarnings {
  const seen = new Set<string>();
  return {
    warn: (w) => seen.add(w),
    print(more = []) {
      for (const w of more) seen.add(w);
      if (!inv.json) for (const w of seen) console.error(` ${pc.yellow(w)}`);
    },
  };
}

/**
 * The project around the working folder (see `projectFor`). Outside an sfdx project it is a one-line usage error;
 * what the opening has to say (a standard schema of another API version) is printed once.
 */
export function openOrFail(inv: Invocation): OpenedProject {
  try {
    const project = projectFor({ folder: inv.cwd, flags: inv.flags });
    if (!inv.json) for (const n of project.notes) console.error(pc.dim(` ${n}`));
    return project;
  } catch (err) {
    throw new CliError((err as Error).message);
  }
}

/** The org's existing data from the seed folder (--seed), checked against the project schema (docs/explanation/design/data.md). Null, after reporting it (and telling `failed`), on a bad file. */
export function loadSeed(inv: Invocation, project: OpenedProject, failed?: (reason: string) => void): SeedRecord[] | null {
  const fail = (message: string): null => {
    failed?.(message);
    if (inv.json) console.log(JSON.stringify({ error: message }, null, 2));
    else console.error(` ${sym.fail} ${message}`);
    process.exitCode = 1;
    return null;
  };
  try {
    const seed = readOrgData(project, inv.value('--seed'));
    if (!inv.json && seed.files) {
      console.error(pc.dim(` seed: ${seed.records.length} records from ${seed.files} files`));
      for (const w of seed.warnings) console.error(` ${pc.yellow(w)}`);
    }
    return seed.records;
  } catch (err) {
    if (!(err instanceof SeedError)) throw err;
    return fail(err.message);
  }
}
