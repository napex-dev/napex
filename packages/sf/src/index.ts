// Running the Salesforce CLI and reading why it failed. On Windows `sf` is a batch file, which Node does not start by itself: cross-spawn runs it through cmd.exe and keeps each argument as it is.

import { spawn } from 'cross-spawn';

/** Why an `sf` command failed, with what it printed: with `--json` the reason is in `stdout`. */
export class SfError extends Error {
  /** The exit code; `ENOENT` when `sf` is not installed. */
  readonly code: number | string | undefined;
  readonly stdout: string;

  constructor(message: string, code: number | string | undefined, stdout: string) {
    super(message);
    this.code = code;
    this.stdout = stdout;
  }
}

/** The reason a failed command gave in its JSON: sf's own with --json, or the API's for a REST request. Undefined when it printed none. */
export function sfReason(err: unknown): string | undefined {
  try {
    const out = JSON.parse((err as { stdout?: string }).stdout ?? '') as { message?: string } | { message?: string }[];
    return Array.isArray(out) ? out[0]?.message : out.message;
  } catch {
    return undefined;
  }
}

/** Runs `sf` with the arguments and returns what it printed. Rejects with an `SfError` when it cannot start or does not end with 0. */
export function runSf(args: string[], options: { env?: NodeJS.ProcessEnv; cwd?: string } = {}): Promise<{ stdout: string }> {
  return new Promise((resolve, reject) => {
    const sf = spawn('sf', args, { ...options, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    const out: Buffer[] = [];
    const err: Buffer[] = [];
    sf.stdout!.on('data', (chunk: Buffer) => out.push(chunk));
    sf.stderr!.on('data', (chunk: Buffer) => err.push(chunk));
    const text = (chunks: Buffer[]) => Buffer.concat(chunks).toString('utf8');
    sf.on('error', (e: NodeJS.ErrnoException) => reject(new SfError(e.message, e.code, '')));
    sf.on('close', (code) => {
      if (code === 0) resolve({ stdout: text(out) });
      else reject(new SfError(`Command failed: sf ${args.join(' ')}\n${text(err)}`, code ?? undefined, text(out)));
    });
  });
}
