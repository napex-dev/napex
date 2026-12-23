// The flags of the commands that are not project flags: which take a value, which a .napexrc may hold, and the splitting of a command line into words, flags and values.

import { FlagError, PROJECT_FLAGS } from '@napex/project';

/** A flag of a command that is not a project flag. */
interface OwnFlag {
  /** Takes a value: the next word, or `--flag=value`. A switch takes none. */
  value?: true;
  /** A .napexrc may hold it: a run's setup or a project's standing choice, as opposed to what one run asks for. */
  rc?: true;
  /** The value is a path, relative to the file that names it. */
  path?: true;
  /** May stand alone, and takes a value only after `=`: what follows `=` is that value, not on or off. */
  optional?: true;
}

/** Every flag a command can take besides the project flags (PROJECT_FLAGS): a command lists the ones it takes in the registry. */
export const OWN_FLAGS: Record<string, OwnFlag> = {
  '--seed': { value: true, rc: true, path: true },
  '--jobs': { value: true, rc: true },
  '--target-org': { value: true, rc: true },
  '--output': { value: true },
  '--package-xml': { value: true },
  '--port': { value: true },
  '--record-id': { value: true },
  // May be given again, one property each.
  '--prop': { value: true },
  '--width': { value: true },
  '--host': { value: true },
  '--slds': { value: true },
  // `preview`: the preview state, who its page runs as and what answers its callouts. `--as...` and not
  // `--user-name` or `--assign-perms`, which are the project's own user and go for the whole server.
  '--state': { value: true },
  '--as': { value: true },
  '--as-profile': { value: true },
  '--as-perms': { value: true },
  '--as-psgs': { value: true },
  '--as-role': { value: true },
  '--callout-mock': { value: true },
  '--json': {},
  '--verbose': {},
  '--all': {},
  '--census': {},
  // A switch: the words of the command line are then the classes and triggers to cover.
  '--covering': { optional: true },
  '--include-packages': {},
  // Coverage of a test run (docs/explanation/design/coverage.md): asked for by one run, so no .napexrc holds them.
  '--coverage': {},
  '--min-coverage': { value: true },
  '--lcov': { value: true },
  // The JUnit file of a test run: asked for by one run, like --lcov.
  '--junit': { value: true },
  // Whether a Gap fails a test run (docs/explanation/design/distribution.md): a project's standing choice.
  '--allow-gaps': { rc: true },
  '--references': {},
  '--recursive': {},
  '--force': {},
  '--refresh': {},
  '--text': {},
  // A switch; the folder to fetch into is `--fetch-missing=<folder>`, never the next word.
  '--fetch-missing': { optional: true },
};

/** Whether `flag` is on or off: it takes no value, so only `=on`, `=off` and the like may follow it. */
export function isSwitch(flag: string): boolean {
  const own = OWN_FLAGS[flag];
  return !!own && !own.value && !own.optional;
}

/** The flags of `names` a .napexrc may hold, as `resolveFlags` takes them. */
export function rcFlagsOf(names: string[]): Record<string, { path?: boolean }> {
  return Object.fromEntries(names.filter((n) => OWN_FLAGS[n]?.rc).map((n) => [n, { path: !!OWN_FLAGS[n]!.path }]));
}

/** Whether `flag` takes the next word as its value. */
function takesWord(flag: string): boolean {
  const project = PROJECT_FLAGS[flag];
  return project ? !project.switch && !project.bare : !!OWN_FLAGS[flag]?.value;
}

/** What a command line holds: the words that are not flags nor flag values, and the value each flag was given on the line (`''` for a switch named without one). */
export function splitArgv(argv: string[]): { words: string[]; given: Map<string, string>; each: [flag: string, value: string][] } {
  const words: string[] = [];
  const given = new Map<string, string>();
  /** Every flag as it was given, for the ones that may be given again. */
  const each: [string, string][] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (!arg.startsWith('--')) {
      words.push(arg);
      continue;
    }
    const eq = arg.indexOf('=');
    const flag = eq < 0 ? arg : arg.slice(0, eq);
    if (eq >= 0) given.set(flag, arg.slice(eq + 1));
    else if (takesWord(flag)) {
      const value = argv[++i];
      if (value === undefined || value.startsWith('--')) throw new FlagError(`${flag} needs a value`);
      given.set(flag, value);
    } else given.set(flag, '');
    each.push([flag, given.get(flag)!]);
  }
  return { words, given, each };
}
