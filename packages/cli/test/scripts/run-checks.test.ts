// The runner of the pre-commit hook: every check runs, and every failure is reported.

import { describe, expect, it } from 'vitest';
import { folderWith, runScript } from '../repo-script';

const says = (text: string, status: number) => `node -e "console.error('${text}'); process.exit(${status})"`;
const run = (scripts: Record<string, string>) => runScript('run-checks.mjs', '--root', folderWith({ 'package.json': JSON.stringify({ scripts }) }));

describe('the checks before a commit', () => {
  it('pass when each of them does', () => {
    const r = run({ typecheck: says('types', 0), 'check:one': says('one', 0) });
    expect(r.stderr).toBe('');
    expect(r.status).toBe(0);
  });

  it('report every failure, not only the first', () => {
    const r = run({ typecheck: says('bad types', 2), 'check:one': says('fine', 0), 'check:two': says('bad two', 1) });
    expect(r.stderr).toContain('npm run typecheck failed');
    expect(r.stderr).toContain('bad types');
    expect(r.stderr).toContain('npm run check:two failed');
    expect(r.stderr).toContain('bad two');
    expect(r.stderr).not.toContain('fine');
    expect(r.status).toBe(1);
  });

  it('leave conformance and the tests to the one who commits', () => {
    const r = run({ typecheck: says('types', 0), test: says('test', 1), 'check:conformance': says('conformance', 1) });
    expect(r.status, r.stderr).toBe(0);
  });
});
