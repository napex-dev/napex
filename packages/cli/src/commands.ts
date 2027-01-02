// The command registry: every command of the CLI, one entry per line. Adding a command is one entry here and a module in commands/, imported when the command runs so that no command loads another's code.

import { existsSync } from 'node:fs';
import { extname } from 'node:path';
import type { Invocation } from './invocation.ts';

export interface Command {
  name: string;
  flags: string[];
  opensProject: boolean;
  commandLineOnly?: true;
  words?: number;
  run(inv: Invocation): void | Promise<void>;
  refused?(argv: string[], reason: string, cwd: string): Promise<void>;
  usage: string[];
}

const conformance = () => import('./commands/conformance.ts');
const maintainerCommands: Command[] = !existsSync(new URL(`./commands/conformance${extname(import.meta.url)}`, import.meta.url)) ? [] : [
  { name: 'conformance ask', flags: ['--with', '--setup', '--keep', '--target-org', '--json'], opensProject: false, commandLineOnly: true, run: async (inv) => (await conformance()).conformanceAskCommand(inv), usage: ["napex conformance ask <question>... | - [--with <name>='<value> | <value>']... [--setup <apex>] [--keep <area>/<slug>] [--target-org <scratch-org-alias>] [--json]   what a scratch org answers, beside Napex; - reads one question a line from stdin; --keep records them as a case"] },
  { name: 'conformance check', flags: ['--verbose', '--json'], opensProject: false, run: async (inv) => (await conformance()).conformanceCheckCommand(inv), usage: ['napex conformance check [filter...] [--verbose] [--json]'] },
  { name: 'conformance new', words: 2, flags: [], opensProject: false, run: async (inv) => (await conformance()).conformanceNewCommand(inv), usage: ['napex conformance new <area> <slug>   writes cases/<area>/NNN-<slug>.apex (area uiapi: .uiapi.json, area compile: .compile.cls) with the next free number; area tests or coverage: Tst_<Slug>.cls'] },
  { name: 'conformance record', flags: ['--target-org', '--compare'], opensProject: false, commandLineOnly: true, run: async (inv) => (await conformance()).conformanceRecordCommand(inv), usage: ['napex conformance record [--target-org <scratch-org-alias>] [--compare] [filter...]   without --target-org in a free org of the pool; --compare writes nothing and compares (no filter: a sample of every area)'] },
];

export const COMMANDS: Command[] = [
  { name: 'run', words: 1, flags: ['--seed', '--trace', '--heap', '--json'], opensProject: true, run: async (inv) => (await import('./commands/run.ts')).runCommand(inv), usage: ['napex run <script.apex> [--seed <dir>] [--trace] [--heap strict|warn|off] [--json]   in a folder with sfdx-project.json'] },
  {
    name: 'test',
    flags: [
      '--seed',
      '--verbose',
      '--all',
      '--include-packages',
      '--jobs',
      '--heap',
      '--timeout',
      '--json',
      '--trace',
      '--census',
      '--covering',
      '--coverage',
      '--min-coverage',
      '--lcov',
      '--junit',
      '--allow-gaps',
    ],
    opensProject: true,
    run: async (inv) => (await import('./commands/test-run/test.ts')).testCommand(inv),
    refused: async (argv, reason, cwd) => (await import('./commands/test-run/junit.ts')).junitOfRefused(argv, reason, cwd),
    usage: [
      'napex test <TestClass[.method,method]> [--coverage] [--lcov <file>] [--junit <file>] [--allow-gaps] [--heap strict|warn|off] [--timeout <seconds>|off] [--seed <dir>] [--verbose] [--trace] [--census] [--json]',
      'napex test --covering <Class | file>... [--coverage] [--min-coverage <percent>] [--lcov <file>] [--junit <file>] [--allow-gaps] [--jobs <n>] [--heap strict|warn|off] [--timeout <seconds>|off] [--seed <dir>] [--verbose] [--trace] [--census] [--json]   the test classes that name the class, or the object of the trigger',
      'napex test <TestClass> <TestClass>... | --all [--include-packages] [--coverage] [--min-coverage <percent>] [--lcov <file>] [--junit <file>] [--allow-gaps] [--jobs <n>] [--heap strict|warn|off] [--timeout <seconds>|off] [--seed <dir>] [--verbose] [--trace] [--census] [--json]',
    ],
  },
  ...maintainerCommands,
  { name: 'preview', words: 1, flags: ['--seed', '--port', '--record-id', '--prop', '--width', '--host', '--slds', '--state', '--as', '--as-profile', '--as-perms', '--as-psgs', '--as-role', '--callout-mock', '--json'], opensProject: true, run: async (inv) => (await import('./commands/preview/preview.ts')).previewCommand(inv), usage: ['napex preview [component] [--seed <dir>] [--port <n>] [--state <name>] [--record-id <id>] [--prop <name>=<value>]... [--width <px>] [--host page|modal] [--slds 1|2] [--as <username> | --as-profile <name> [--as-perms <a,b>] [--as-psgs <a,b>] [--as-role <name>]] [--callout-mock <Class>] [--json]   the Lightning web components, live in a browser'] },
  { name: 'gaps', words: 1, flags: ['--all', '--shareable', '--json'], opensProject: true, run: async (inv) => (await import('./commands/gaps/gaps.ts')).gapsCommand(inv), usage: ['napex gaps [TestClass] [--all] [--shareable] [--json]   --shareable: counts and features without a name from the project, to paste into an issue'] },
  { name: 'check', flags: ['--references', '--package-xml', '--fetch-missing', '--recursive', '--target-org', '--verbose', '--json'], opensProject: true, run: async (inv) => (await import('./commands/check/check.ts')).checkCommand(inv), usage: ['napex check [--references] [--package-xml <file>] [--fetch-missing[=<folder>] [--recursive] [--target-org <org>]] [--verbose] [--json]   exit 0 clean, 1 compile errors, 3 missing metadata'] },
  { name: 'package add', words: 1, flags: ['--target-org', '--output'], opensProject: false, run: async (inv) => (await import('./commands/package/package.ts')).packageAddCommand(inv), usage: ['napex package add <Namespace> --target-org <org-alias> --output <file>'] },
  { name: 'fake', words: 2, flags: ['--force'], opensProject: true, run: async (inv) => (await import('./commands/package/package.ts')).fakeCommand(inv), usage: ['napex fake <Namespace.Class> [method,method...] --package <file> --fakes <dir> [--force]'] },
  { name: 'docs build', words: 0, flags: ['--refresh', '--json'], opensProject: false, run: async (inv) => (await import('./commands/docs/docs.ts')).docsBuildCommand(inv), usage: ["napex docs build [--refresh] [--json]   downloads Salesforce's guides and builds the index `docs` reads"] },
  { name: 'docs', flags: ['--text', '--json'], opensProject: false, run: async (inv) => (await import('./commands/docs/docs.ts')).docsCommand(inv), usage: ['napex docs <Class[.member] | topic> [--text] [--json]'] },
  { name: 'cache clear', words: 0, flags: [], opensProject: false, run: async (inv) => (await import('./commands/cache.ts')).cacheClearCommand(inv), usage: ['napex cache clear'] },
];

export function commandOf(words: string[]): Command | undefined {
  return COMMANDS.find((c) => c.name === words.slice(0, 2).join(' ')) ?? COMMANDS.find((c) => c.name === words[0]);
}
