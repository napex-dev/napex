import { describe, expect, it } from 'vitest';
import { createRuntime } from '@napex/runtime';
import { stdlib } from '@napex/stdlib';

const run = (apex: string) => {
  const r = createRuntime({ plugins: stdlib }).runAnonymous(apex);
  return r.notImplemented ?? r.debug.map((d) => d.message).join('\n');
};

// Counts no recording can pin report 0 usage (case limits/017 records what holds).
describe('OrgLimit values an org keeps changing', () => {
  it.each(['DailyApiRequests', 'PermissionSets', 'ContentPublicationLimit'])('reports 0 for %s', (name) => {
    expect(run(`System.debug(OrgLimits.getMap().get('${name}').getValue());`)).toBe('0');
  });

  it('answers the others and the limit of the ones it cannot', () => {
    expect(run(`OrgLimit l = OrgLimits.getMap().get('DailyApiRequests'); System.debug(l.getName() + ' ' + l.getLimit()); System.debug(OrgLimits.getMap().get('SingleEmail').getValue());`)).toBe('DailyApiRequests 5000000\n0');
  });
});
