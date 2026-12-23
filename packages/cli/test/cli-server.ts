// The warm CLI process behind `runCli` (cli-process.ts): runs one command line after another without loading the source again.
// main.ts is evaluated afresh for each, under the folder, environment and arguments it was sent; the modules it imports stay.

import { pathToFileURL } from 'node:url';

export interface CliRequest {
  args: string[];
  cwd: string;
  env: Record<string, string | undefined>;
}

export interface CliResult {
  status: number;
  stdout: string;
  stderr: string;
}

/** Thrown where the CLI ends its process, which here ends only the command. */
class Exit extends Error {}

const main = pathToFileURL(process.argv[2]!).href;
const home = process.cwd();
let runs = 0;

async function run({ args, cwd, env }: CliRequest): Promise<CliResult> {
  const out = { stdout: '', stderr: '' };
  const real = { exit: process.exit, stdout: process.stdout.write, stderr: process.stderr.write };
  for (const stream of ['stdout', 'stderr'] as const) {
    process[stream].write = ((chunk: string | Uint8Array, encoding?: unknown, done?: unknown) => {
      out[stream] += typeof chunk === 'string' ? chunk : Buffer.from(chunk).toString('utf8');
      const written = typeof encoding === 'function' ? encoding : done;
      if (typeof written === 'function') written();
      return true;
    }) as typeof process.stdout.write;
  }
  process.exit = ((code?: number) => {
    process.exitCode = code ?? process.exitCode ?? 0;
    throw new Exit();
  }) as typeof process.exit;
  for (const key of Object.keys(process.env)) if (env[key] === undefined) delete process.env[key];
  Object.assign(process.env, Object.fromEntries(Object.entries(env).filter(([, value]) => value !== undefined)));
  process.chdir(cwd);
  process.argv.splice(2, Infinity, ...args);
  process.exitCode = undefined;
  try {
    await import(`${main}?run=${++runs}`);
  } catch (err) {
    if (!(err instanceof Exit)) {
      out.stderr += err instanceof Error ? err.stack : String(err);
      process.exitCode = 1;
    }
  } finally {
    // Windows does not delete a folder that a process is in.
    process.chdir(home);
    process.exit = real.exit;
    process.stdout.write = real.stdout;
    process.stderr.write = real.stderr;
  }
  const status = Number(process.exitCode ?? 0);
  process.exitCode = undefined;
  return { status, ...out };
}

process.on('message', (request: CliRequest) => void run(request).then((result) => process.send!(result)));
process.on('disconnect', () => process.exit(0));
