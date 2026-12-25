// What `run` and `preview` share: opening the project, the seed folder and the run's warnings.

import pc from 'picocolors';
import { openProject, readOrgData, type OpenedProject } from '@napex/project';
import type { SeedRecord } from '@napex/apex-model';
import { SeedError } from '@napex/org/records';
import { CliError, type Invocation } from '../invocation.ts';
import { sym } from '../format.ts';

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

export function openOrFail(inv: Invocation): OpenedProject {
  try {
    const project = openProject(inv.cwd, inv.flags);
    if (!inv.json) for (const n of project.notes) console.error(pc.dim(` ${n}`));
    return project;
  } catch (err) {
    throw new CliError((err as Error).message);
  }
}

export function loadSeed(inv: Invocation, project: OpenedProject): SeedRecord[] | null {
  const fail = (message: string): null => {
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
