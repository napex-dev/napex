// A project written into a temporary folder, and what its tests answer through the entry of testing.
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { PROJECT_FLAGS, resolveFlags, type ProjectFlags } from '../src/index.ts';
import { runTests, type TestReport, type TestRequest } from '../src/testing/index.ts';

const put = (dir: string, path: string, body: string): void => {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), body);
};

export function projectFolder(files: Record<string, string> = {}, sourceApiVersion = '68.0'): string {
  const dir = mkdtempSync(join(tmpdir(), 'napex-project-'));
  put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion }));
  mkdirSync(join(dir, 'force-app'));
  for (const [path, body] of Object.entries(files)) put(dir, path, body);
  return dir;
}

export const flagsOf = (folder: string, ...argv: string[]): ProjectFlags => resolveFlags({ argv, accepts: Object.keys(PROJECT_FLAGS), own: {}, folder, env: { NAPEX_NO_RC: '1' } }).project;

export const testRun = (folder: string, target: string, more: Partial<TestRequest> = {}): Promise<TestReport> => runTests({ folder, targets: [target], jobs: 1, ...more });

export async function outcomes(folder: string, target: string, more: Partial<TestRequest> = {}): Promise<string[]> {
  const [only] = (await testRun(folder, target, more)).classes;
  if (!only!.methods.length) return [only!.error?.message ?? only!.compileProblem ?? only!.status];
  return only!.methods.map((m) => (m.outcome === 'Pass' ? 'Pass' : `${m.outcome}: ${m.message ?? m.notImplemented}`));
}
