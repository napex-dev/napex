#!/usr/bin/env node
// napex CLI entry: finds the command of the command line in the registry, resolves its flags and runs it. Every command supports --json for agents; without it, output is formatted for people.

import { FlagError } from '@napex/project';
import { commandOf, type Command } from './commands.ts';
import { CliError, UsageError, invocationOf, type Invocation } from './invocation.ts';
import { retired } from './retired.ts';
import { splitArgv } from './flags.ts';
import { usageText } from './usage.ts';

// Commands that print a report set process.exitCode instead of calling
// process.exit(): exiting drops what is still buffered for a pipe (64 KB).

const argv = process.argv.slice(2);

function fail(message: string, code: number): never {
  if (message) console.error(`napex: ${message}`);
  process.exit(code);
}

/** The command of this line and its invocation; a command that is refused one is told. */
function start(): { command: Command; inv: Invocation } {
  const { words } = splitArgv(argv);
  const command = commandOf(words);
  try {
    const gone = retired(argv, words);
    if (gone) throw new CliError(gone);
    if (!command) throw new UsageError();
    return { command, inv: invocationOf(command, argv) };
  } catch (err) {
    if (err instanceof CliError || err instanceof FlagError) command?.refused?.(argv, err.message);
    throw err;
  }
}

try {
  const { command, inv } = start();
  await command.run(inv);
} catch (err) {
  if (err instanceof UsageError) {
    console.error(usageText());
    process.exit(2);
  }
  if (err instanceof CliError) fail(err.message, err.code);
  if (err instanceof FlagError) fail(err.message, 2);
  throw err;
}
