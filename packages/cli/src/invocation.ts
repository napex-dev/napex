// One run of a command: its words, its flags (the command line over .napexrc), the project flags they resolve to, and the two ways a command ends early.

import { PROJECT_FLAGS, resolveFlags, switchValue, FlagError, type ProjectFlags } from '@napex/project';
import { isSwitch, rcFlagsOf, splitArgv } from './flags.ts';

export class UsageError extends Error {}

export function need<T>(value: T | undefined): T {
  if (value === undefined) throw new UsageError();
  return value;
}

export class CliError extends Error {
  readonly code: number;
  constructor(message: string, code = 2) {
    super(message);
    this.code = code;
  }
}

export interface Invocation {
  args: string[];
  cwd: string;
  json: boolean;
  verbose: boolean;
  flags: ProjectFlags;
  has(flag: string): boolean;
  value(flag: string): string | undefined;
  values(flag: string): string[];
}

export interface CommandShape {
  name: string;
  flags: string[];
  opensProject: boolean;
  commandLineOnly?: true;
  words?: number;
}

export interface InvocationOptions {
  cwd?: string;
  env?: Record<string, string | undefined>;
  home?: string;
  configHome?: string;
}

export function invocationOf(command: CommandShape, argv: string[], opts: InvocationOptions = {}): Invocation {
  const cwd = opts.cwd ?? process.cwd();
  const accepts = [...command.flags, ...(command.opensProject ? Object.keys(PROJECT_FLAGS) : [])];
  let resolved;
  let line;
  let switches;
  try {
    line = splitArgv(argv);
    resolved = resolveFlags({ argv, accepts, own: command.commandLineOnly ? {} : rcFlagsOf(command.flags), folder: cwd, env: opts.env, home: opts.home, configHome: opts.configHome });
    const named = [...Object.entries(resolved.own), ...line.given].filter(([flag]) => isSwitch(flag));
    switches = new Map(named.map(([flag, text]) => [flag, switchValue(flag, text)]));
  } catch (err) {
    if (!(err instanceof FlagError)) throw err;
    throw new CliError(err.message);
  }
  const { words, given, each } = line;
  const args = words.slice(command.name.split(' ').length);
  const extra = args[command.words ?? args.length];
  if (extra !== undefined) throw new CliError(`${command.name} takes ${command.words} argument(s), and ${extra} is one too many`);
  return {
    args,
    cwd,
    json: switches.get('--json') ?? false,
    verbose: switches.get('--verbose') ?? false,
    flags: resolved.project,
    has: (flag) => switches.get(flag) ?? given.has(flag),
    value: (flag) => given.get(flag) || resolved.own[flag],
    values: (flag) => each.filter(([f]) => f === flag).map(([, value]) => value),
  };
}
