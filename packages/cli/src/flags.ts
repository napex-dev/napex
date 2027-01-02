// The flags of the commands that are not project flags: which take a value, which a .napexrc may hold, and the splitting of a command line into words, flags and values.

import { FlagError, PROJECT_FLAGS } from '@napex/project';

interface OwnFlag {
  value?: true;
  rc?: true;
  path?: true;
  optional?: true;
}

export const OWN_FLAGS: Record<string, OwnFlag> = {
  '--seed': { value: true, rc: true, path: true },
  '--jobs': { value: true, rc: true },
  '--heap': { value: true, rc: true },
  '--timeout': { value: true, rc: true },
  '--target-org': { value: true, rc: true },
  '--output': { value: true },
  '--package-xml': { value: true },
  '--port': { value: true },
  '--record-id': { value: true },
  '--prop': { value: true },
  '--width': { value: true },
  '--host': { value: true },
  '--slds': { value: true },
  '--state': { value: true },
  '--as': { value: true },
  '--as-profile': { value: true },
  '--as-perms': { value: true },
  '--as-psgs': { value: true },
  '--as-role': { value: true },
  '--callout-mock': { value: true },
  '--json': {},
  '--trace': {},
  '--verbose': {},
  '--compare': {},
  '--with': { value: true },
  '--setup': { value: true },
  '--keep': { value: true },
  '--all': {},
  '--shareable': {},
  '--census': {},
  '--covering': { optional: true },
  '--include-packages': {},
  '--coverage': {},
  '--min-coverage': { value: true },
  '--lcov': { value: true },
  '--junit': { value: true },
  '--allow-gaps': { rc: true },
  '--references': {},
  '--recursive': {},
  '--force': {},
  '--refresh': {},
  '--text': {},
  '--fetch-missing': { optional: true },
};

export function isSwitch(flag: string): boolean {
  const own = OWN_FLAGS[flag];
  return !!own && !own.value && !own.optional;
}

export function rcFlagsOf(names: string[]): Record<string, { path?: boolean }> {
  return Object.fromEntries(names.filter((n) => OWN_FLAGS[n]?.rc).map((n) => [n, { path: !!OWN_FLAGS[n]!.path }]));
}

function takesWord(flag: string): boolean {
  const project = PROJECT_FLAGS[flag];
  return project ? !project.switch && !project.bare : !!OWN_FLAGS[flag]?.value;
}

export function splitArgv(argv: string[]): { words: string[]; given: Map<string, string>; each: [flag: string, value: string][] } {
  const words: string[] = [];
  const given = new Map<string, string>();
  const each: [string, string][] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (!arg.startsWith('--')) {
      if (/^-\D/.test(arg)) throw new FlagError(`unknown flag ${arg} (napex --help lists the flags)`);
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
