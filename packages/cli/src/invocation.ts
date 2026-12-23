// One run of a command: its words, its flags (the command line over .napexrc), the project flags they resolve to, and the two ways a command ends early.

import { PROJECT_FLAGS, resolveFlags, switchValue, FlagError, type ProjectFlags } from '@napex/project';
import { isSwitch, rcFlagsOf, splitArgv } from './flags.ts';

/** The command line is wrong: the usage is printed, the exit code is 2. */
export class UsageError extends Error {}

/** `value`, or the usage error when the command line left it out. */
export function need<T>(value: T | undefined): T {
  if (value === undefined) throw new UsageError();
  return value;
}

/** A run that stops with a message and an exit code (2 for a usage problem, 1 for a failure); the message is printed as `napex: <message>`. */
export class CliError extends Error {
  readonly code: number;
  constructor(message: string, code = 2) {
    super(message);
    this.code = code;
  }
}

export interface Invocation {
  /** The words after the command's own name (the script of `run`, the test classes of `test`). */
  args: string[];
  /** The folder the run happens in; the sfdx project is found from here. */
  cwd: string;
  json: boolean;
  verbose: boolean;
  /** The project flags: .napexrc files under the command line. */
  flags: ProjectFlags;
  /** Whether a flag is named: on the command line (`--all`, or `--fetch-missing=<folder>`), or a switch a .napexrc may hold, there. A switch turned off (`=off`) is not. */
  has(flag: string): boolean;
  /** The value of a value flag: from the command line, else from a .napexrc. */
  value(flag: string): string | undefined;
  /** Every value the command line gave a flag that may be given again (`--prop`). */
  values(flag: string): string[];
}

/** What `invocationOf` needs to know of a command. */
export interface CommandShape {
  /** One or two words: `run`, `cache clear`. */
  name: string;
  /** The flags it takes besides the project flags. */
  flags: string[];
  opensProject: boolean;
}

export interface InvocationOptions {
  cwd?: string;
  /** Tests give their own environment, home and config folder so no real .napexrc is read. */
  env?: Record<string, string | undefined>;
  home?: string;
  configHome?: string;
}

/** The invocation of `command` with `argv` (the words and flags after the program name, command words included). A flag the command does not take is a UsageError. */
export function invocationOf(command: CommandShape, argv: string[], opts: InvocationOptions = {}): Invocation {
  const cwd = opts.cwd ?? process.cwd();
  const accepts = [...command.flags, ...(command.opensProject ? Object.keys(PROJECT_FLAGS) : [])];
  let resolved;
  let line;
  /** The switches named, on or off: the command line over .napexrc. */
  let switches;
  try {
    line = splitArgv(argv);
    resolved = resolveFlags({ argv, accepts, own: rcFlagsOf(command.flags), folder: cwd, env: opts.env, home: opts.home, configHome: opts.configHome });
    const named = [...Object.entries(resolved.own), ...line.given].filter(([flag]) => isSwitch(flag));
    switches = new Map(named.map(([flag, text]) => [flag, switchValue(flag, text)]));
  } catch (err) {
    if (!(err instanceof FlagError)) throw err;
    throw new CliError(err.message);
  }
  const { words, given, each } = line;
  return {
    args: words.slice(command.name.split(' ').length),
    cwd,
    json: switches.get('--json') ?? false,
    verbose: switches.get('--verbose') ?? false,
    flags: resolved.project,
    has: (flag) => switches.get(flag) ?? given.has(flag),
    value: (flag) => given.get(flag) || resolved.own[flag],
    values: (flag) => each.filter(([f]) => f === flag).map(([, value]) => value),
  };
}
