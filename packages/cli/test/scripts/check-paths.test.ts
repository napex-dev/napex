// The repository check that a path named in a document is there.

import { describe, expect, it } from 'vitest';
import { folderWith, git, runScript, write } from '../repo-script.ts';

const tree = { 'packages/org/src/records/limits.ts': '', 'scripts/a.mjs': '', 'docs/explanation/design/saves.md': '' };
function tracked(files: Record<string, string>): string {
  const root = folderWith({ ...tree, ...files });
  git(root, 'add', '-A');
  return root;
}
const check = (path: string, text: string) => runScript('check-paths.mjs', '--root', tracked({ [path]: text }));

describe('the paths named in documents', () => {
  it.each([
    'the whole path, `packages/org/src/records/limits.ts`',
    'the end of one, `records/limits.ts` or `limits.ts`',
    'a folder, `packages/org/src/records/` or `packages/org`',
    'a link up to the repository root, [script](../scripts/a.mjs#usage)',
    'a link beside the document, [saves](explanation/design/saves.md#order)',
    'a pattern, `packages/*/src/index.ts`, and a placeholder, `cases/<area>/NNN-<slug>.apex`',
    'a file of the reader, `force-app/main/default/classes/A.cls` or `.napexrc`',
    'code, `a/b` and `System.debug(1)`',
  ])('takes %s', (text) => {
    const r = check('docs/a.md', text);
    expect(r.stderr).toBe('');
    expect(r.status).toBe(0);
  });

  it.each([
    ['a whole path', '`packages/stdlib/src/limits.ts`'],
    ['a short one', '`stdlib/limits.ts`'],
    ['a bare file name', '`save-limits.ts`'],
    ['a folder', '`packages/stdlib`'],
    ['a link', '[gone](explanation/gone.md)'],
    ['a link missing its parent traversal', '[script](scripts/a.mjs#usage)'],
  ])('refuses %s of a file that is gone, and says where', (_, text) => {
    const r = check('docs/a.md', `one\n${text}`);
    expect(r.stderr).toContain('docs/a.md:2');
    expect(r.status).toBe(1);
  });

  it('reads tracked files only: a folder a run beside it makes and removes is not its business', () => {
    const root = tracked({});
    write(root, { 'packages/lightning/preview/dist-1/notes.md': '`gone/file.ts`' });
    expect(runScript('check-paths.mjs', '--root', root).status).toBe(0);
  });
});
