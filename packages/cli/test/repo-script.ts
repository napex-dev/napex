// Runs a script of scripts/ as a process on a temporary git folder.

import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const repo = fileURLToPath(new URL('../../..', import.meta.url));

export const cleanEnv = (): NodeJS.ProcessEnv => Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(GIT_|npm_)/i.test(key)));

export function git(cwd: string, ...args: string[]): string {
  return execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=no-hooks', ...args], { cwd, encoding: 'utf8', env: cleanEnv() });
}

export function write(root: string, files: Record<string, string>): void {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
}

export function folderWith(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'napex-repo-check-'));
  git(root, 'init', '--quiet', '--initial-branch=main');
  write(root, files);
  return root;
}

export function runScript(script: string, ...args: string[]) {
  const r = spawnSync(process.execPath, [join(repo, 'scripts', script), ...args], { encoding: 'utf8', env: cleanEnv() });
  const root = args[args.indexOf('--root') + 1]!;
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, read: (path: string) => readFileSync(join(root, path), 'utf8') };
}
