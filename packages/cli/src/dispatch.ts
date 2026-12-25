// One command line, from its words to the exit code.

import { readFileSync } from 'node:fs';
import { FlagError } from '@napex/project';
import { commandOf } from './commands.ts';
import { splitArgv } from './flags.ts';
import { CliError, UsageError, invocationOf, type InvocationOptions } from './invocation.ts';
import { usageText } from './usage.ts';

export async function dispatch(argv: string[], options: InvocationOptions = {}): Promise<void> {
  try {
    if (argv.includes('--help') || argv.includes('-h') || argv[0] === 'help') {
      console.log(usageText(commandOf(argv.filter((a, i) => a !== 'help' || i))));
      return;
    }
    if (argv.includes('--version')) {
      console.log((JSON.parse(readFileSync(new URL('../../../package.json', import.meta.url), 'utf8')) as { version: string }).version);
      return;
    }
    const { words } = splitArgv(argv);
    const command = commandOf(words);
    if (!command) throw new UsageError();
    let inv;
    try {
      inv = invocationOf(command, argv, options);
    } catch (err) {
      if (err instanceof CliError || err instanceof FlagError) await command.refused?.(argv, err.message, options.cwd ?? process.cwd());
      throw err;
    }
    await command.run(inv);
  } catch (err) {
    if (err instanceof UsageError) console.error(usageText());
    else if (err instanceof CliError || err instanceof FlagError) {
      if (err.message) console.error(`napex: ${err.message}`);
    } else throw err;
    process.exitCode = err instanceof CliError ? err.code : 2;
  }
}
