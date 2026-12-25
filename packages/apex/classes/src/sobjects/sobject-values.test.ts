import { describe, expect, it } from 'vitest';
import type { SObjectDescribe } from '@napex/apex-model';
import { connectedPorts } from '@napex/project';
import { createRuntime } from '@napex/apex-interpreter';
import { builtInClasses } from '@napex/apex-classes';
import { orgRuntime } from '@napex/project/org-kit';

const widget: SObjectDescribe = {
  name: 'Widget__c',
  fields: [
    { name: 'Id', type: 'id' },
    { name: 'Name', type: 'string', createable: true, updateable: true },
    { name: 'Price__c', type: 'currency', createable: true, updateable: true },
    { name: 'Parent__c', type: 'reference', createable: true, updateable: true, referenceTo: ['Widget__c'], relationshipName: 'Parent__r' },
  ],
  childRelationships: [{ childSObject: 'Widget__c', field: 'Parent__c', relationshipName: 'Children__r' }],
};
const gadget: SObjectDescribe = { name: 'Gadget__c', partial: true, fields: [{ name: 'Id', type: 'id' }] };
const objects = [widget, gadget];

const runtime = () => orgRuntime({ objects });
const debug = (script: string) => {
  const r = runtime().runAnonymous(script);
  expect(r.notImplemented).toBeNull();
  expect(r.exception).toBeNull();
  return r.debug.map((d) => d.message);
};

describe('SObject values', () => {
  it('are built from the describe, with fields set in the order written', () => {
    expect(debug(`Widget__c w = new Widget__c(price__c = 2, Name = 'w');\nSystem.debug(w);\nSystem.debug(w.PRICE__C);\nSystem.debug(w.Id);`)).toEqual([
      'Widget__c:{Price__c=2, Name=w}',
      '2',
      'null',
    ]);
  });

  it('widen numbers to the field type: a currency field holds a Decimal', () => {
    expect(debug(`Widget__c w = new Widget__c(Price__c = 2);\nw.Price__c = 3;\nObject o = w.Price__c;\nSystem.debug(o instanceof Integer);`)).toEqual(['false']);
  });

  it('reach parent records by relationship name; a field through a null parent is null', () => {
    expect(debug(`Widget__c w = new Widget__c();\nSystem.debug(w.Parent__r.Parent__r.Name);\nw = new Widget__c(Parent__r = new Widget__c(Name = 'p'));\nSystem.debug(w.Parent__r.Name);`)).toEqual([
      'null',
      'p',
    ]);
  });

  it('read a child relationship no query fetched as an empty list, and are gaps for fields a partial describe does not list (cases soql/144, soql/138)', () => {
    expect(debug(`Widget__c w = new Widget__c();\nSystem.debug(w.Children__r.size());`)).toEqual(['0']);
    expect(runtime().runAnonymous(`Gadget__c g = new Gadget__c();\nObject o = g.Size__c;`).notImplemented).toMatch(/field 'Size__c' on Gadget__c/);
  });

  it('are SObjects for casts, instanceof and SObjectType', () => {
    expect(debug(`Object o = new Widget__c();\nSystem.debug(o instanceof SObject);\nSystem.debug(o instanceof Gadget__c);\nSystem.debug(((SObject) o).getSObjectType() == Widget__c.SObjectType);`)).toEqual([
      'true',
      'false',
      'true',
    ]);
  });

  it('are a gap without a schema', () => {
    const r = createRuntime({ nativeClasses: builtInClasses, ...connectedPorts() }).runAnonymous(`Object o = new Widget__c();`);
    expect(r.notImplemented).toMatch(/^not implemented: new Widget__c\(\)/);
  });
});

describe('SObject describes', () => {
  it('give the key prefix and the record types from the schema, and gaps for what it lacks', () => {
    const d: SObjectDescribe = { name: 'Thing__c', keyPrefix: 'a01', fields: [{ name: 'Id', type: 'id' }], recordTypes: [{ developerName: 'Master', name: 'Master', id: '012000000000000AAA', master: true }] };
    const rt = orgRuntime({ objects: [...objects, d] });
    const r = rt.runAnonymous(`System.debug(Thing__c.SObjectType.getDescribe().getKeyPrefix());\nSystem.debug(Thing__c.SObjectType.getDescribe(SObjectDescribeOptions.DEFERRED).getRecordTypeInfosByDeveloperName().get('Master').getRecordTypeId());`);
    expect(r.debug.map((x) => x.message)).toEqual(['a01', '012000000000000AAA']);
    expect(runtime().runAnonymous(`Object o = Widget__c.SObjectType.getDescribe().getRecordTypeInfosByDeveloperName();`).notImplemented).toMatch(/record types of Widget__c/);
  });
});
