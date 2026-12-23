// The project flags and where they come from: the flag registry, .napexrc files and the command line, layered into one ProjectFlags (docs/explanation/design/project.md).

import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { isAbsolute, join, resolve } from 'node:path';
import { ORG_SETTINGS } from '@napex/mirror';
import { findProjectRoot, type ProjectFlags } from './open.ts';

export const RC_FILE = '.napexrc';
/** Set to any value to read no rc file: a run with defaults only. */
export const SKIP_RC_ENV = 'NAPEX_NO_RC';

/** One flag a run can be given on the command line or in an rc file. `set` puts its values, in the order given, on the flags; `dir` is the folder a relative path in a value is relative to. */
interface FlagSpec {
  /** A switch takes no value: naming it sets it. */
  switch?: true;
  /** The flag may be given again: `set` adds its values, the values of every rc file are kept, and the command line's replace them all. */
  repeatable?: true;
  set(flags: ProjectFlags, values: string[], dir: string): void;
  /** The flag may stand alone (`--person-accounts`) or take its value after `=` (`--enhanced-email=off`); it never takes the next word. */
  bare?: true;
}

const path = (dir: string, p: string) => (isAbsolute(p) || p.startsWith('~/') ? p : resolve(dir, p));

/** The names in values that may each list several, comma-separated. */
const names = (values: string[]): string[] => values.flatMap((v) => v.split(',')).map((s) => s.trim()).filter(Boolean);

/** `namespace=folder` as a source folder; `=folder` is a folder of the project's own classes, with no namespace. */
function sourceOf(raw: string, dir: string): { path: string; namespace?: string } {
  const eq = raw.indexOf('=');
  if (eq < 0) throw new FlagError(`--source needs <namespace>=<folder>, got ${raw}`);
  const namespace = raw.slice(0, eq);
  return { ...(namespace ? { namespace } : {}), path: path(dir, raw.slice(eq + 1)) };
}

/** `Object__c=a1A` as the object and its three-character key prefix. */
function keyPrefixOf(raw: string): [string, string] {
  const m = /^(\w+)=([A-Za-z0-9]{3})$/.exec(raw);
  if (!m) throw new FlagError(`--key-prefix needs <Object>=<three characters>, got ${raw}`);
  return [m[1]!, m[2]!];
}

/**
 * Every flag that shapes how a project opens. A later ticket adds a flag with one line here and a field on ProjectFlags;
 * a command takes it by listing it among the flags it accepts.
 */
export const PROJECT_FLAGS: Record<string, FlagSpec> = {
  '--default-duplicate-rules': { switch: true, set: (f, v) => (f.defaultDuplicateRules = switchValue('--default-duplicate-rules', v[v.length - 1]!)) },
  '--middle-names': { switch: true, set: (f, v) => (f.middleNames = switchValue('--middle-names', v[v.length - 1]!)) },
  '--package': { repeatable: true, set: (f, v, dir) => (f.packages = [...(f.packages ?? []), ...v.map((p) => path(dir, p))]) },
  '--fakes': { set: (f, v, dir) => (f.fakes = path(dir, v[v.length - 1]!)) },
  '--key-prefix': { repeatable: true, set: (f, v) => (f.keyPrefixes = { ...f.keyPrefixes, ...Object.fromEntries(v.map(keyPrefixOf)) }) },
  '--source': { repeatable: true, set: (f, v, dir) => (f.sources = [...(f.sources ?? []), ...v.map((raw) => sourceOf(raw, dir))]) },
  '--locale': { set: (f, v) => (f.locale = v[v.length - 1]) },
  '--timezone': { set: (f, v) => (f.timeZone = v[v.length - 1]) },
  '--currency': { set: (f, v) => (f.currency = v[v.length - 1]) },
  ...settingFlags(),
  '--user-name': { set: (f, v) => (f.userName = v[v.length - 1]) },
  '--role': { set: (f, v) => (f.role = v[v.length - 1]) },
  '--assign-perms': { set: (f, v) => (f.assignPerms = names(v)) },
  '--assign-psg': { set: (f, v) => (f.assignPsg = names(v)) },
};

/** `--person-accounts`, `--enhanced-email`...: one flag per org setting, on when bare, `=on` or `=off`. */
function settingFlags(): Record<string, FlagSpec> {
  return Object.fromEntries(
    ORG_SETTINGS.map((setting) => {
      const flag = `--${setting.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
      const set = (f: ProjectFlags, v: string[]) => {
        (f.settings ??= {})[setting] = switchValue(flag, v[v.length - 1] ?? '');
      };
      return [flag, { set, bare: true } satisfies FlagSpec];
    }),
  );
}

/** The flags a command line may name that are not a project flag, in the usage error for an unknown one: the org settings. */
const settingFlagNames = () => Object.keys(PROJECT_FLAGS).filter((f) => PROJECT_FLAGS[f]!.bare);

export class FlagError extends Error {}

/** Whether a switch is on, from what stands behind it: nothing, `=on` or `=true` is on, `=off` or `=false` is off, anything else is an error. */
export function switchValue(flag: string, text: string): boolean {
  if (['', 'on', 'true'].includes(text)) return true;
  if (['off', 'false'].includes(text)) return false;
  throw new FlagError(`${flag}: on or off, got ${text}`);
}

export interface ResolveOptions {
  /** The command line after the command: flags and their values. */
  argv: string[];
  /** The flags the command takes, project flags and its own. */
  accepts: string[];
  /** The value flags of the command that are not project flags and may also stand in an rc file (`--seed`); `path`: the value is a path, relative to the file that names it. */
  own?: Record<string, { path?: boolean }>;
  /** Where the run happens; its project root holds the project's rc file. */
  folder: string;
  /** Defaults to the real environment, home folder and user config folder; tests pass their own. */
  env?: Record<string, string | undefined>;
  home?: string;
  configHome?: string;
}

/** A flag and its value from an rc file, one per line; comments, blank lines and lines that do not start with a dash are not flags. */
function rcLines(file: string): { flag: string; value: string }[] {
  const out: { flag: string; value: string }[] = [];
  for (const raw of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line.startsWith('-')) continue; // blank, a # comment, or not a flag
    const cut = line.search(/[\s=]/);
    const flag = cut < 0 ? line : line.slice(0, cut);
    const value = cut < 0 ? '' : line.slice(cut + 1).trim().replace(/^(["'])(.*)\1$/, '$2');
    out.push({ flag, value });
  }
  return out;
}

/**
 * The flags of a run: user config folder, then home folder, then the project, then the command line. A flag a later
 * layer names replaces the earlier layers' value; a repeatable flag (`--source`, `--package`) adds the values of every
 * file, until the command line names it, whose values replace them all. A flag in a file the command does not take is
 * ignored; on the command line it is an error (FlagError). NAPEX_NO_RC skips the files.
 * `project` holds the project flags; `own` the values the files gave the command's own flags (`opts.own`), which the
 * command line is read for separately.
 */
export function resolveFlags(opts: ResolveOptions): { project: ProjectFlags; own: Record<string, string> } {
  const env = opts.env ?? process.env;
  const home = opts.home ?? homedir();
  const configHome = opts.configHome ?? env.XDG_CONFIG_HOME ?? join(home, '.config');
  const own = opts.own ?? {};
  const files: { flag: string; value: string; dir: string }[][] = [];
  if (!env[SKIP_RC_ENV]) {
    const projectDir = findProjectRoot(opts.folder) ?? resolve(opts.folder);
    for (const dir of [join(configHome, 'napex'), home, projectDir]) {
      const file = join(dir, RC_FILE);
      if (existsSync(file)) files.push(rcLines(file).filter((l) => (l.flag in PROJECT_FLAGS || l.flag in own) && opts.accepts.includes(l.flag)).map((l) => ({ ...l, dir })));
    }
  }
  const cli = commandLine(opts);
  const flags: ProjectFlags = {};
  const ownValues: Record<string, string> = {};
  for (const name of new Set([...files.flat(), ...cli].map((l) => l.flag))) {
    const named = [...files, cli].map((layer) => layer.filter((l) => l.flag === name)).filter((layer) => layer.length);
    if (name in own) {
      const last = named[named.length - 1]!.at(-1)!;
      ownValues[name] = own[name]!.path ? path(last.dir, last.value) : last.value;
      continue;
    }
    const spec = PROJECT_FLAGS[name]!;
    // A repeatable flag keeps every file's values unless the command line names it; any other flag, its last layer's.
    const used = !spec.repeatable ? [named[named.length - 1]!] : cli.some((l) => l.flag === name) ? [cli.filter((l) => l.flag === name)] : named;
    for (const layer of used) spec.set(flags, layer.map((l) => l.value), layer[0]!.dir);
  }
  return { project: flags, own: ownValues };
}

/** The project flags of a run, layered as `resolveFlags` says. */
export const resolveProjectFlags = (opts: ResolveOptions): ProjectFlags => resolveFlags(opts).project;

/** `--flag=value` as the flag and its value; an argument without `=` has no value. Only a flag is split: `--source ns=folder` keeps its value. */
const splitEquals = (arg: string): [string, string | undefined] => {
  const eq = arg.startsWith('--') ? arg.indexOf('=') : -1;
  return eq < 0 ? [arg, undefined] : [arg.slice(0, eq), arg.slice(eq + 1)];
};

/** The project flags on the command line, with the working folder as their base; any other flag the command does not take is an error. */
function commandLine(opts: ResolveOptions): { flag: string; value: string; dir: string }[] {
  const out: { flag: string; value: string; dir: string }[] = [];
  for (let i = 0; i < opts.argv.length; i++) {
    const [a, inline] = splitEquals(opts.argv[i]!);
    if (!a.startsWith('--')) continue;
    if (!opts.accepts.includes(a)) throw new FlagError(`unknown flag ${a}. Org settings: ${settingFlagNames().join(', ')} (each on, or =off)`);
    if (!(a in PROJECT_FLAGS)) continue;
    if (PROJECT_FLAGS[a]!.bare || PROJECT_FLAGS[a]!.switch) {
      out.push({ flag: a, value: inline ?? '', dir: resolve(opts.folder) });
      continue;
    }
    const value = opts.argv[++i];
    if (value === undefined || value.startsWith('--')) throw new FlagError(`${a} needs a value`);
    out.push({ flag: a, value, dir: resolve(opts.folder) });
  }
  return out;
}
