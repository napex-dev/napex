// The push hook's guard against publishing the history of the archived private repository.

import { execFileSync, spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cleanEnv, folderWith, git, repo } from '../repo-script';

const BEFORE = '2026-12-28T12:57:00Z';
const AFTER = '2026-12-28T13:30:00Z';

function repoWithCommits(...dates: string[]): string {
  const root = folderWith({});
  for (const date of dates) {
    const env = { ...cleanEnv(), GIT_COMMITTER_DATE: date };
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', 'commit', '--quiet', '--allow-empty', '--no-verify', '-m', date], { cwd: root, env });
  }
  return root;
}

const push = (root: string, commit: string) =>
  spawnSync(process.execPath, [join(repo, 'scripts/check-push.mjs')], { cwd: root, encoding: 'utf8', env: cleanEnv(), input: `refs/heads/work ${commit} refs/heads/work ${'0'.repeat(40)}\n` });

const head = (root: string) => git(root, 'rev-parse', 'HEAD').trim();

describe('a push', () => {
  it('passes when every commit is from after the move', () => {
    const root = repoWithCommits(AFTER, AFTER);
    const r = push(root, head(root));
    expect(r.stderr).toBe('');
    expect(r.status).toBe(0);
  });

  it('is refused when an older commit is below a new one', () => {
    const root = repoWithCommits(BEFORE, BEFORE, AFTER);
    const r = push(root, head(root));
    expect(r.stderr).toContain('refs/heads/work holds 2 commits from before Napex moved');
    expect(r.status).toBe(1);
  });

  it('passes when it deletes a branch', () => {
    expect(push(repoWithCommits(BEFORE), '0'.repeat(40)).status).toBe(0);
  });
});
