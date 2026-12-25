import { describe, expect, it } from 'vitest';
import type { SObjectDescribe } from '@napex/apex-model';
import { orgRuntime } from '@napex/project/org-kit';

const text = { type: 'string', createable: true, updateable: true, nillable: true };
const widget = { name: 'Widget__c', keyPrefix: 'a01', fields: [{ name: 'Id', type: 'id' }, { name: 'Name', ...text }, { name: 'Org__c', type: 'string', custom: true, formula: '$Organization.Name' }] } as SObjectDescribe;

describe('a formula field a trigger cannot be given', () => {
  const run = (body: string) => {
    const rt = orgRuntime({ objects: [widget] });
    rt.loadTrigger(`trigger W on Widget__c (before insert) { for (Widget__c w : Trigger.new) { ${body} } }`, 'T.trigger');
    return rt.runAnonymous(`insert new Widget__c(Name = 'a'); System.debug('saved');`);
  };

  it.each(['System.debug(w.Org__c);', `System.debug(w.get('Org__c'));`, 'System.debug(w);', 'System.debug(JSON.serialize(w));'])('stops with its gap on %s', (body) => {
    expect(run(body).notImplemented).toContain('the formula of Widget__c.Org__c: $Organization');
  });

  it('does not stop a trigger that does not read it', () => {
    const r = run('System.debug(w.Name);');
    expect(r.notImplemented).toBeNull();
    expect(r.debug.map((d) => d.message)).toEqual(['a', 'saved']);
  });
});
