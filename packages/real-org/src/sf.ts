// Running the Salesforce CLI and reading why it failed. On Windows `sf` is a batch file, which Node does not start by itself: cross-spawn runs it through cmd.exe and keeps each argument as it is.

import { spawn } from 'cross-spawn';

class SfError extends Error {
  readonly code: number | string | undefined;
  readonly stdout: string;

  constructor(message: string, code: number | string | undefined, stdout: string) {
    super(message);
    this.code = code;
    this.stdout = stdout;
  }
}

export function sfReason(err: unknown): string | undefined {
  try {
    const out = JSON.parse((err as { stdout?: string }).stdout ?? '') as { message?: string } | { message?: string }[];
    return Array.isArray(out) ? out[0]?.message : out.message;
  } catch {
    return undefined;
  }
}

export function runSf(args: string[], options: { env?: NodeJS.ProcessEnv; cwd?: string } = {}): Promise<{ stdout: string }> {
  const env = { ...(options.env ?? process.env), SF_SKIP_NEW_VERSION_CHECK: 'true', SF_DISABLE_TELEMETRY: 'true' };
  return new Promise((resolve, reject) => {
    const sf = spawn('sf', args, { ...options, env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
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
