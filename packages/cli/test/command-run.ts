// Runs a command line in this process and gathers what it printed and the exit code it left, as a shell would see them. Worker threads started from here get Node's compile cache, as the preload gives the CLI's.
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import { vi } from 'vitest';
import { dispatch } from '../src/dispatch.ts';

process.env.NODE_COMPILE_CACHE ??= join(tmpdir(), 'node-compile-cache');

export async function napex(cwd: string, args: string[], env: Record<string, string | undefined> = { NAPEX_NO_RC: '1' }): Promise<{ status: number; stdout: string; stderr: string }> {
  const out = { stdout: '', stderr: '' };
  const spies = (['log', 'error'] as const).map((method) =>
    vi.spyOn(console, method).mockImplementation((...parts: unknown[]) => void (out[method === 'log' ? 'stdout' : 'stderr'] += stripVTControlCharacters(`${parts.join(' ')}\n`))),
  );
  process.exitCode = undefined;
  try {
    await dispatch(args, { cwd, env, home: env.HOME, configHome: env.XDG_CONFIG_HOME });
    return { status: Number(process.exitCode ?? 0), ...out };
  } finally {
    process.exitCode = undefined;
    for (const spy of spies) spy.mockRestore();
  }
}
