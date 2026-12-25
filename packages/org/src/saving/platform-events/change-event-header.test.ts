import { describe, expect, it } from 'vitest';
import { orgRuntime } from '@napex/project/org-kit';

describe('EventBus.ChangeEventHeader', () => {
  it('stops with a Gap on a null recordIds, which the org fails on with an internal error', () => {
    const result = orgRuntime().runAnonymous(`EventBus.ChangeEventHeader h = new EventBus.ChangeEventHeader(); h.recordIds = null;`);
    expect(result.notImplemented?.replace(/ \(.*/, '')).toBe('not implemented: assigning null to EventBus.ChangeEventHeader.recordIds');
  });

  it('runs a method that only reads the header', () => {
    const result = orgRuntime().runAnonymous(`System.debug(new EventBus.ChangeEventHeader().recordIds);`);
    expect(result.debug.map((d) => d.message)).toEqual(['()']);
  });
});
