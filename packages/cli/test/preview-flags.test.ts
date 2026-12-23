import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NODE_FLAGS } from '../src/testpool.ts';
import { main } from './cli-process.ts';

// What `preview` refuses of its flags, before it opens a project.

const refusal = (...args: string[]) => {
  const r = spawnSync(process.execPath, [...NODE_FLAGS, main, 'preview', ...args], { cwd: mkdtempSync(join(tmpdir(), 'napex-preview-flags-')), encoding: 'utf8' });
  return { status: r.status, error: r.stderr };
};

describe('napex preview flags', () => {
  it('names the values --host and --slds take', () => {
    expect(refusal('card', '--host', 'popup')).toMatchObject({ status: 2, error: expect.stringContaining('--host takes page or modal, got popup') });
    expect(refusal('card', '--slds', '3')).toMatchObject({ status: 2, error: expect.stringContaining('--slds takes 1 or 2, got 3') });
  });

  it('needs a component for them', () => {
    expect(refusal('--host', 'modal')).toMatchObject({ status: 2, error: expect.stringContaining('--host needs a component') });
    expect(refusal('--slds', '2')).toMatchObject({ status: 2, error: expect.stringContaining('--slds needs a component') });
  });
});
