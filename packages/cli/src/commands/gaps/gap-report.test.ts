import { stripVTControlCharacters } from 'node:util';
import { describe, expect, it } from 'vitest';
import { gapReport } from '../../format.ts';

const at = (line: number) => ({ file: 'classes/Near.cls', line, col: 1 });

describe('gapReport', () => {
  it('prints the ranked list and what it cannot tell', () => {
    const missing = ['System.madeUpNear', 'System.madeUpFar', 'System.madeUpDead'].map((feature, i) => ({ feature, general: feature, count: 1, direct: 2 - i, reached: 2 - i, examples: [at(i + 1)] }));
    const text = gapReport({ warnings: [], root: null, classes: 4, namespaces: { org: 4 }, parseErrors: [], gaps: [], missing, automations: [{ feature: 'assignment rule Route on Case', general: 'assignment rule … on …' }], flows: { startable: 0, built: 0, blocked: [], apart: { scheduled: [], screen: [], surveys: [] } }, nativeUses: { total: 9, unresolved: 1 } }, false);
    expect(text).toMatch(/System\.madeUpNear[\s\S]*System\.madeUpFar[\s\S]*System\.madeUpDead/);
    expect(text).toContain('4 features missing');
    expect(text).toContain('assignment rule Route on Case');
    expect(text).toContain('the checker cannot tell');
  });
});

describe('gapReport, flows', () => {
  it('leads with the save a step stops and ends with the count', () => {
    const steps = [{ step: 'Do', reason: 'element transforms', general: 'element transforms' }];
    const flows = { startable: 3, built: 2, blocked: [{ object: 'Case', event: 'insert' as const, flows: [{ flow: 'Route', steps }] }], apart: { scheduled: ['Nightly'], screen: [], surveys: [] } };
    const text = gapReport({ warnings: [], root: null, classes: 0, namespaces: {}, parseErrors: [], gaps: [], missing: [], automations: [], flows, nativeUses: { total: 0, unresolved: 0 } }, false);
    expect(text).toMatch(/Case, on insert[\s\S]*Route\.Do {2}element transforms[\s\S]*2 of 3 active flows[\s\S]*1 scheduled/);
  });

  it('counts the blocked flows beside the features in its last line', () => {
    const steps = [{ step: 'Do', reason: 'element transforms', general: 'element transforms' }];
    const flow = { flow: 'Route', steps };
    const flows = { startable: 1, built: 0, blocked: [{ object: 'Case', event: 'insert' as const, flows: [flow] }, { object: 'Case', event: 'update' as const, flows: [flow] }], apart: { scheduled: [], screen: [], surveys: [] } };
    const text = gapReport({ warnings: [], root: null, classes: 0, namespaces: {}, parseErrors: [], gaps: [], missing: [], automations: [], flows, nativeUses: { total: 0, unresolved: 0 } }, false);
    expect(stripVTControlCharacters(text)).toContain('0 features missing · 1 flow with a step that is not built · 0 parse errors');
  });
});
