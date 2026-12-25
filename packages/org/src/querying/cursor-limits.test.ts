import { describe, expect, it } from 'vitest';
import { orgRuntime } from '@napex/project/org-kit';

describe('the cursor limits', () => {
  it('stops with a Gap past the cursor limit, which no recording reaches', () => {
    const result = orgRuntime({ objects: [{ name: 'Account', keyPrefix: '001', fields: [{ name: 'Id', type: 'id' }] }] }).runAnonymous(
      `for (Integer i = 0; i < 51; i++) Database.getCursor('SELECT Id FROM Account');`,
    );
    expect(result.notImplemented?.replace(/ \(.*/, '')).toBe('not implemented: going over the Apex cursors limit');
  });
});
