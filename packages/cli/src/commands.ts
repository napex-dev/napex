// The command registry: every command of the CLI, one entry per line. Adding a command is one entry here and a module in commands/.

import { existsSync } from 'node:fs';
import { extname } from 'node:path';
import type { Invocation } from './invocation.ts';
import { junitOfRefused } from './junitrun.ts';
import { cacheClearCommand } from './commands/cache.ts';
import { checkCommand } from './commands/check.ts';
import { docsBuildCommand, docsCommand } from './commands/docs.ts';
import { gapsCommand } from './commands/gaps.ts';
import { fakeCommand, packageAddCommand } from './commands/package.ts';
import { previewCommand } from './commands/preview.ts';
import { runCommand } from './commands/run.ts';
import { testCommand } from './commands/test.ts';

/** One command of the CLI. */
export interface Command {
  /** One or two words: `run`, `cache clear`. */
  name: string;
  /** The flags it takes besides the project flags (see OWN_FLAGS in flags.ts): another flag is a usage error on the command line and ignored in a .napexrc. */
  flags: string[];
  /** Whether it opens the project, and so takes the project flags (PROJECT_FLAGS). */
  opensProject: boolean;
  run(inv: Invocation): void | Promise<void>;
  /** Told when its command line, or a .napexrc, is refused before it can run. */
  refused?(argv: string[], reason: string): void;
  /** The lines `napex` prints for it, the first one the command and its arguments. */
  usage: string[];
}

/** The maintainer's commands: the packed package has neither their module nor packages/conformance (docs/explanation/design/distribution.md). */
const maintainerCommands: Command[] = existsSync(new URL(`./commands/conformance${extname(import.meta.url)}`, import.meta.url)) ? (await import('./commands/conformance.ts')).CONFORMANCE_COMMANDS : [];

export const COMMANDS: Command[] = [
  { name: 'run', flags: ['--seed', '--json'], opensProject: true, run: runCommand, usage: ['napex run <script.apex> [--seed <dir>] [--json]'] },
  {
    name: 'test',
    flags: [
      '--seed',
      '--verbose',
      '--all',
      '--include-packages',
      '--jobs',
      '--json',
      '--census',
      '--covering',
      '--coverage',
      '--min-coverage',
      '--lcov',
      '--junit',
      '--allow-gaps',
    ],
    opensProject: true,
    run: testCommand,
    refused: junitOfRefused,
    usage: [
      'napex test <TestClass[.method,method]> [--coverage] [--lcov <file>] [--junit <file>] [--allow-gaps] [--seed <dir>] [--verbose] [--census] [--json]',
      'napex test --covering <Class | file>... [--coverage] [--min-coverage <percent>] [--lcov <file>] [--junit <file>] [--allow-gaps] [--jobs <n>] [--seed <dir>] [--verbose] [--census] [--json]   the test classes that name the class, or the object of the trigger',
      'napex test <TestClass> <TestClass>... | --all [--include-packages] [--coverage] [--min-coverage <percent>] [--lcov <file>] [--junit <file>] [--allow-gaps] [--jobs <n>] [--seed <dir>] [--verbose] [--census] [--json]',
    ],
  },
  ...maintainerCommands,
  { name: 'preview', flags: ['--seed', '--port', '--record-id', '--prop', '--width', '--host', '--slds', '--state', '--as', '--as-profile', '--as-perms', '--as-psgs', '--as-role', '--callout-mock', '--json'], opensProject: true, run: previewCommand, usage: ['napex preview [component] [--seed <dir>] [--port <n>] [--state <name>] [--record-id <id>] [--prop <name>=<value>]... [--width <px>] [--host page|modal] [--slds 1|2] [--as <username> | --as-profile <name> [--as-perms <a,b>] [--as-psgs <a,b>] [--as-role <name>]] [--callout-mock <Class>] [--json]   the Lightning web components, live in a browser'] },
  { name: 'gaps', flags: ['--all', '--json'], opensProject: true, run: gapsCommand, usage: ['napex gaps [TestClass] [--all] [--json]'] },
  { name: 'check', flags: ['--references', '--package-xml', '--fetch-missing', '--recursive', '--target-org', '--verbose', '--json'], opensProject: true, run: (inv) => checkCommand(inv), usage: ['napex check [--references] [--package-xml <file>] [--fetch-missing[=<folder>] [--recursive] [--target-org <org>]] [--verbose] [--json]   exit 0 clean, 1 compile errors, 3 missing metadata'] },
  { name: 'package add', flags: ['--target-org', '--output'], opensProject: false, run: packageAddCommand, usage: ['napex package add <Namespace> --target-org <org-alias> --output <file>'] },
  { name: 'fake', flags: ['--force'], opensProject: true, run: fakeCommand, usage: ['napex fake <Namespace.Class> [method,method...] --package <file> --fakes <dir> [--force]'] },
  { name: 'docs build', flags: ['--refresh', '--json'], opensProject: false, run: docsBuildCommand, usage: ["napex docs build [--refresh] [--json]   downloads Salesforce's guides and builds the index `docs` reads"] },
  { name: 'docs', flags: ['--text', '--json'], opensProject: false, run: docsCommand, usage: ['napex docs <Class[.member] | topic> [--text] [--json]'] },
  { name: 'cache clear', flags: [], opensProject: false, run: cacheClearCommand, usage: ['napex cache clear'] },
];

/** The command the words of a command line name: a two-word name wins over a one-word one. */
export function commandOf(words: string[]): Command | undefined {
  return COMMANDS.find((c) => c.name === words.slice(0, 2).join(' ')) ?? COMMANDS.find((c) => c.name === words[0]);
}
