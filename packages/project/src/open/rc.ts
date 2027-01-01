// The project flags and where they come from: the flag registry, .napexrc files and the command line, layered into one ProjectFlags (docs/explanation/design/project.md).

import { FlagError } from './flag-error.ts';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { isAbsolute, join, resolve } from 'node:path';
import { ORG_SETTINGS } from '@napex/schema';
import { leavableNamed } from '@napex/apex-model';
import { findProjectRoot } from './open.ts';
import type { ProjectFlags } from './settings.ts';

const RC_FILE = '.napexrc';
const SKIP_RC_ENV = 'NAPEX_NO_RC';

interface FlagSpec {
  switch?: true;
  repeatable?: true;
  set(flags: ProjectFlags, values: string[], dir: string): void;
  bare?: true;
}

const path = (dir: string, p: string) => (isAbsolute(p) || p.startsWith('~/') ? p : resolve(dir, p));

const names = (values: string[]): string[] => values.flatMap((v) => v.split(',')).map((s) => s.trim()).filter(Boolean);

function sourceOf(raw: string, dir: string): { path: string; namespace?: string } {
  const eq = raw.indexOf('=');
  if (eq < 0) throw new FlagError(`--source needs <namespace>=<folder>, got ${raw}`);
  const namespace = raw.slice(0, eq);
  return { ...(namespace ? { namespace } : {}), path: path(dir, raw.slice(eq + 1)) };
}

function keyPrefixOf(raw: string): [string, string] {
  const m = /^(\w+)=([A-Za-z0-9]{3})$/.exec(raw);
  if (!m) throw new FlagError(`--key-prefix needs <Object>=<three characters>, got ${raw}`);
  return [m[1]!, m[2]!];
}

function leaveOutOf(raw: string): string {
  const what = leavableNamed(raw);
  if (!what) throw new FlagError(`--leave-out needs <Type>:<name>, such as Flow:My_Flow, got ${raw}`);
  return what;
}

export const PROJECT_FLAGS: Record<string, FlagSpec> = {
  '--default-duplicate-rules': { switch: true, set: (f, v) => (f.defaultDuplicateRules = switchValue('--default-duplicate-rules', v[v.length - 1]!)) },
  '--package': { repeatable: true, set: (f, v, dir) => (f.packages = [...(f.packages ?? []), ...v.map((p) => path(dir, p))]) },
  '--fakes': { set: (f, v, dir) => (f.fakes = path(dir, v[v.length - 1]!)) },
  '--key-prefix': { repeatable: true, set: (f, v) => (f.keyPrefixes = { ...f.keyPrefixes, ...Object.fromEntries(v.map(keyPrefixOf)) }) },
  '--leave-out': { repeatable: true, set: (f, v) => (f.leaveOut = [...(f.leaveOut ?? []), ...v.map(leaveOutOf)]) },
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


export { FlagError };

function unknownFlag(flag: string, accepts: string[]): string {
  const settings = Object.keys(PROJECT_FLAGS).filter((f) => PROJECT_FLAGS[f]!.bare && accepts.includes(f));
  return `unknown flag ${flag}${settings.length ? `. Org settings: ${settings.join(', ')} (each on, or =off)` : ' (napex --help lists the flags)'}`;
}

export function switchValue(flag: string, text: string): boolean {
  if (['', 'on', 'true'].includes(text)) return true;
  if (['off', 'false'].includes(text)) return false;
  throw new FlagError(`${flag}: on or off, got ${text}`);
}

export interface ResolveOptions {
  argv: string[];
  accepts: string[];
  own?: Record<string, { path?: boolean }>;
  folder: string;
  env?: Record<string, string | undefined>;
  home?: string;
  configHome?: string;
}

function rcLines(file: string): { flag: string; value: string }[] {
  const out: { flag: string; value: string }[] = [];
  for (const raw of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line.startsWith('-')) continue;
    const cut = line.search(/[\s=]/);
    const flag = cut < 0 ? line : line.slice(0, cut);
    const value = cut < 0 ? '' : line.slice(cut + 1).trim().replace(/^(["'])(.*)\1$/, '$2');
    out.push({ flag, value });
  }
  return out;
}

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
    const used = !spec.repeatable ? [named[named.length - 1]!] : cli.some((l) => l.flag === name) ? [cli.filter((l) => l.flag === name)] : named;
    for (const layer of used) spec.set(flags, layer.map((l) => l.value), layer[0]!.dir);
  }
  return { project: flags, own: ownValues };
}

export const resolveProjectFlags = (opts: ResolveOptions): ProjectFlags => resolveFlags(opts).project;

const splitEquals = (arg: string): [string, string | undefined] => {
  const eq = arg.startsWith('--') ? arg.indexOf('=') : -1;
  return eq < 0 ? [arg, undefined] : [arg.slice(0, eq), arg.slice(eq + 1)];
};

function commandLine(opts: ResolveOptions): { flag: string; value: string; dir: string }[] {
  const out: { flag: string; value: string; dir: string }[] = [];
  for (let i = 0; i < opts.argv.length; i++) {
    const [a, inline] = splitEquals(opts.argv[i]!);
    if (!a.startsWith('--')) continue;
    if (!opts.accepts.includes(a)) throw new FlagError(unknownFlag(a, opts.accepts));
    if (!(a in PROJECT_FLAGS)) continue;
    if (PROJECT_FLAGS[a]!.bare || PROJECT_FLAGS[a]!.switch) {
      out.push({ flag: a, value: inline ?? '', dir: resolve(opts.folder) });
      continue;
    }
    const value = inline ?? opts.argv[++i];
    if (value === undefined || (inline === undefined && value.startsWith('--'))) throw new FlagError(`${a} needs a value`);
    out.push({ flag: a, value, dir: resolve(opts.folder) });
  }
  return out;
}
