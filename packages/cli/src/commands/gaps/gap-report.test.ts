import { describe, expect, it } from 'vitest';
import { gapReport } from '../../format.ts';

const at = (line: number) => ({ file: 'classes/Near.cls', line, col: 1 });

describe('gapReport', () => {
  it('prints the ranked list and what it cannot tell', () => {
    const missing = ['System.madeUpNear', 'System.madeUpFar', 'System.madeUpDead'].map((feature, i) => ({ feature, count: 1, direct: 2 - i, reached: 2 - i, examples: [at(i + 1)] }));
    const text = gapReport({ warnings: [], root: null, classes: 4, namespaces: { org: 4 }, parseErrors: [], gaps: [], missing, nativeUses: { total: 9, unresolved: 1 } }, false);
    expect(text).toMatch(/System\.madeUpNear[\s\S]*System\.madeUpFar[\s\S]*System\.madeUpDead/);
    expect(text).toContain('3 features missing');
    expect(text).toContain('the checker cannot tell');
  });
});
