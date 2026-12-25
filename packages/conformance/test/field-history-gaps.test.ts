import { describe, expect, it } from 'vitest';
import { connectedPorts } from '@napex/project';
import { createRuntime } from '@napex/apex-interpreter';
import { builtInClasses } from '@napex/apex-classes';
import { runSteps } from '@napex/conformance';

const id = { name: 'Id', type: 'id' as const };
const field = (name: string, type: string) => ({ name, type, custom: true, createable: true, updateable: true, nillable: true });
const widget = { name: 'Widget__c', keyPrefix: 'a00', trackedFields: ['Count__c'], fields: [id, field('Count__c', 'int')] };
const history = {
  name: 'Widget__History',
  keyPrefix: '017',
  fields: [id, { name: 'ParentId', type: 'reference', referenceTo: ['Widget__c'] }, { name: 'Field', type: 'picklist' }, { name: 'DataType', type: 'picklist' }, { name: 'NewValue', type: 'anytype' }, { name: 'OldValue', type: 'anytype' }],
};
const objects = [widget, history];
const orgTypes = { sobject: (name: string) => objects.find((o) => o.name.toLowerCase() === name.toLowerCase()), sobjects: () => objects, orgSettings: () => ({}) };
const changed = `Widget__c w = new Widget__c(Count__c = 1); insert w; w.Count__c = 2; update w;\n// next transaction\n`;
const run = (query: string) => runSteps(createRuntime({ nativeClasses: builtInClasses, ...connectedPorts(), orgTypes: orgTypes as never }), changed + query, 'x.apex');

describe('field history no recording gives', () => {
  it('stops at a read of the DataType of an unrecorded field type', () => {
    expect(run(`System.debug([SELECT DataType FROM Widget__History WHERE Field != 'created'].DataType);`).notImplemented).toMatch(/field history of Widget__c.Count__c/);
  });

  it('is read around what is not recorded', () => {
    const r = run(`System.debug([SELECT Field FROM Widget__History WHERE Field != 'created'].Field);`);
    expect([r.notImplemented, r.debug.map((d) => d.message)]).toEqual([null, ['Count__c']]);
  });

  it('stops at an order by Field', () => {
    expect(run(`System.debug([SELECT Id FROM Widget__History ORDER BY Field]);`).notImplemented).toMatch(/ORDER BY Widget__History.Field/);
  });
});
