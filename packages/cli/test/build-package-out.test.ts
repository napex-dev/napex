// `build-package.mjs --out` names a folder that is deleted before the build, so it is refused unless it is the build's to delete.

import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, realpathSync, symlinkSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { put } from './cli-process.ts';

/** A stand-in for the repository holding a copy of the script, so that what a wrong run deletes is thrown away anyway. */
function fakeRepo(): { dir: string; repo: string } {
  const dir = mkdtempSync(join(tmpdir(), 'napex-out-'));
  const repo = join(dir, 'repo');
  mkdirSync(join(repo, 'scripts'), { recursive: true });
  mkdirSync(join(repo, 'node_modules'));
  mkdirSync(join(repo, 'packages/preview/src'), { recursive: true });
  for (const file of ['scripts/build-package.mjs', 'packages/preview/src/interface.ts']) copyFileSync(fileURLToPath(new URL(`../../../${file}`, import.meta.url)), join(repo, file));
  const lexer = createRequire(import.meta.url).resolve('es-module-lexer');
  symlinkSync(realpathSync(dirname(dirname(lexer))), join(repo, 'node_modules/es-module-lexer'), 'junction');
  put(repo, 'precious.txt', 'keep');
  // Enough for the build to get as far as deleting --out.
  put(repo, 'packages/cli/package.json', '{}');
  return { dir, repo };
}

/** The build itself fails in the stand-in, which has no packages: only what happens to --out is looked at. */
const build = (repo: string, out: string) => spawnSync(process.execPath, [join(repo, 'scripts/build-package.mjs'), '--out', out], { cwd: repo, encoding: 'utf8' });

describe('build-package --out', () => {
  it.each([
    ['the repository', (repo: string) => repo],
    ['the repository named as the working folder', () => '.'],
    ['a folder that holds the repository', (_: string, dir: string) => dir],
  ])('refuses %s', (_, outOf) => {
    const { dir, repo } = fakeRepo();
    const r = build(repo, outOf(repo, dir));
    expect(r.stderr).toContain('holds the repository');
    expect(r.status).toBe(1);
    expect(existsSync(join(repo, 'precious.txt'))).toBe(true);
  });

  it.each([
    ['other files', ['notes.txt']],
    ['another package', ['package/package.json']],
    ['an earlier build and other files', ['.napex-build', 'notes.txt']],
  ])('refuses a folder with %s', (_, files) => {
    const { dir, repo } = fakeRepo();
    const out = join(dir, 'out');
    for (const file of files) put(out, file, '{"name":"something-else"}');
    const r = build(repo, out);
    expect(r.stderr).toContain('not an earlier build');
    expect(r.status).toBe(1);
    for (const file of files) expect(existsSync(join(out, file))).toBe(true);
  });

  it.each([
    ['an empty folder', []],
    ['an earlier build', ['.napex-build', 'package/old.js', 'napex-cli-0.0.1.tgz']],
    ['a build made before the folder was marked', ['package/package.json', 'napex-cli-0.0.1.tgz']],
  ])('replaces %s', (_, files) => {
    const { dir, repo } = fakeRepo();
    const out = join(dir, 'out');
    mkdirSync(out);
    for (const file of files) put(out, file, '{"name":"@napex/cli"}');
    const r = build(repo, out);
    expect(r.stderr).not.toMatch(/holds the repository|not an earlier build/);
    for (const file of files.filter((f) => f !== '.napex-build')) expect(existsSync(join(out, file))).toBe(false);
  });
});
