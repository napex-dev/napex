import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COMMANDS } from '../../commands.ts';
import { invocationOf } from '../../invocation.ts';
import { previewCommand } from './preview.ts';

const refusal = (...args: string[]) => {
  const cwd = mkdtempSync(join(tmpdir(), 'napex-preview-flags-'));
  return previewCommand(invocationOf(COMMANDS.find((c) => c.name === 'preview')!, ['preview', ...args], { cwd, env: { NAPEX_NO_RC: '1' } }));
};

describe('napex preview flags', () => {
  it('names the values --host and --slds take', async () => {
    await expect(refusal('card', '--host', 'popup')).rejects.toThrow('--host takes page or modal, got popup');
    await expect(refusal('card', '--slds', '3')).rejects.toThrow('--slds takes 1 or 2, got 3');
  });

  it('needs a component for them', async () => {
    await expect(refusal('--host', 'modal')).rejects.toThrow('--host needs a component');
    await expect(refusal('--slds', '2')).rejects.toThrow('--slds needs a component');
  });
});
