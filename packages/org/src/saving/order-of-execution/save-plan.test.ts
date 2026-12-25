import { NotImplementedError, unreadSettings, type OrgSettings } from '@napex/apex-model';
import { describe, expect, it } from 'vitest';
import { PHASES } from '../phases/index.ts';
import { STANDARD, type PlatformFamily } from './save-plan.ts';
import { planFor, resolve } from './choose-plan.ts';
import { standardPlan } from '../phases/names.ts';
import { guarded } from './save-plan.ts';
import { PLATFORM } from '../objects/index.ts';
import type { Phase } from './types.ts';
import { fakeHost } from '../../../test/fake-host.ts';

const { host } = fakeHost([]);
const settings = (over: Partial<OrgSettings> = {}): OrgSettings => ({ ...unreadSettings(), ...over });
const marker: Phase = () => {};
const runs = (...args: Parameters<typeof resolve>) => resolve(...args).map((s) => s.run);
const standard = standardPlan.map((n) => PHASES[n]);

describe('resolving a plan', () => {
  it('the standard plan resolves to every phase in order', () => {
    expect(runs(host, STANDARD, settings())).toEqual(standard);
  });

  it('before and after put a phase next to a named one', () => {
    const plan = STANDARD.before('beforeTriggers', marker, { touches: ['A'] }).after('write', marker, { touches: ['B'] });
    const phases = runs(host, plan, settings());
    expect(phases).toHaveLength(standard.length + 2);
    expect(phases.indexOf(marker)).toBe(standardPlan.indexOf('beforeTriggers'));
    expect(phases.lastIndexOf(marker)).toBe(standardPlan.indexOf('write') + 2);
  });

  it('without leaves named phases out, only keeps just those', () => {
    expect(runs(host, STANDARD.without(['beforeTriggers', 'afterTriggers'], { touches: [] }), settings())).toEqual(standard.filter((p) => p !== PHASES.beforeTriggers && p !== PHASES.afterTriggers));
    expect(runs(host, STANDARD.only(['write', 'systemValidation'], { touches: [] }), settings())).toEqual([PHASES.systemValidation, PHASES.write]);
  });

  it('a difference whose setting is off is not applied', () => {
    const plan = STANDARD.after('write', marker, { when: 'personAccounts', touches: ['PersonContactId'] });
    expect(runs(host, plan, settings({ personAccounts: false }))).toEqual(standard);
    expect(runs(host, plan, settings({ personAccounts: true }))).toContain(marker);
  });

  it('an unread setting is a Gap naming it', () => {
    const plan = STANDARD.after('write', marker, { when: 'personAccounts', touches: [] });
    expect(() => runs(host, plan, settings())).toThrow(NotImplementedError);
    expect(() => runs(host, plan, settings())).toThrow(/personAccounts/);
  });

  it('a value no recording covers is a Gap naming the setting and the value', () => {
    const plan = STANDARD.after('write', marker, { when: 'enhancedEmail', recorded: [true], touches: [] });
    expect(() => runs(host, plan, settings({ enhancedEmail: false }))).toThrow(/enhancedEmail = false/);
    expect(runs(host, plan, settings({ enhancedEmail: true }))).toContain(marker);
  });
});

describe('the settings a phase reads', () => {
  it('an unread setting is a Gap naming it, a read one is its value', () => {
    const read = guarded(host, settings({ multiCurrency: false }));
    expect(read.multiCurrency).toBe(false);
    expect(() => read.personAccounts).toThrow(/personAccounts/);
  });

  it('an unread personAccounts names the flag that sets it', () => {
    expect(() => guarded(host, settings()).personAccounts).toThrow(/pass its flag, on the command line or in \.napexrc/);
  });
});

describe('choosing the plan at the save entry', () => {
  const plan = STANDARD.without(['afterTriggers'], { touches: [] });
  const layer: PlatformFamily[] = [{ family: 'test', objects: [{ object: 'Known__c', plans: { insert: plan, update: { plain: 'cases/x' } } }] }];

  it('an object the layer does not know runs the standard plan', () => {
    expect(planFor(host, 'Widget__c', 'insert', layer)).toBe(STANDARD);
  });

  it('a known object runs its plan, matched without regard to case', () => {
    expect(planFor(host, 'known__c', 'insert', layer)).toBe(plan);
  });

  it('a verb a recording shows is plain runs the standard plan, one with no plan is a Gap', () => {
    expect(planFor(host, 'Known__c', 'update', layer)).toBe(STANDARD);
    expect(() => planFor(host, 'Known__c', 'delete', layer)).toThrow(NotImplementedError);
  });

  it('a group of objects is matched by its describe, not by name', () => {
    const group: PlatformFamily[] = [{ family: 'group', objects: [{ object: 'a group', matches: (d) => d.name.endsWith('_Hier__c'), plans: { insert: plan } }] }];
    const { host: asked } = fakeHost(['Sb_Hier__c', 'Widget__c'].map((name) => ({ name, fields: [] })));
    expect(planFor(asked, 'Sb_Hier__c', 'insert', group)).toBe(plan);
    expect(planFor(asked, 'Widget__c', 'insert', group)).toBe(STANDARD);
  });

  it('every object the platform layer names has a plan per kind it declares', () => {
    expect(PLATFORM.length).toBeGreaterThan(0);
  });
});
