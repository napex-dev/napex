// The variables a Get Records hands the fields of the found record to, over a fake host.

import { describe, expect, it } from 'vitest';
import { boolean, findField, setField, sobjectOf, type ApexObject, type SObjectDescribe } from '@napex/apex-model';
import { fakeFlows, flow, record, sobjectNamed, startAt, variable } from '../../running/fake-flow-host.ts';

const plain = sobjectNamed('Widget__c', ['Tag__c']);
const widget = { ...plain, fields: [...plain.fields, { name: 'On__c', type: 'boolean' }, { name: 'Day__c', type: 'date' }, { name: 'Count__c', type: 'double' }] } as unknown as SObjectDescribe;
const to = (target: string, field: string) => `<outputAssignments><assignToReference>${target}</assignToReference><field>${field}</field></outputAssignments>`;
const get = (body: string) => `<recordLookups><name>Get</name><object>Widget__c</object>${body}</recordLookups>`;
const before = (name: string) => `<variables><name>${name}</name><dataType>String</dataType><isOutput>true</isOutput><value><stringValue>before</stringValue></value></variables>`;

const run = (body: string, rows: ApexObject[], variables = before('vName') + before('vTag')) =>
  fakeFlows([flow('Hands', `${variables}${get(body)}${startAt('Get')}`)], { queryMany: (queries) => queries.map(() => rows) }, [widget]).invoke();

const both = to('vName', 'Name') + to('vTag', 'Tag__c');

describe('Get Records that hands its fields to variables', () => {
  it('overwrites every named variable on a match, with null for an empty field', () => {
    expect(run(both, [record(widget, { Name: 'a' })])).toEqual({ vName: 'a', vTag: null });
  });

  it('keeps the variables without a match, or empties them where set to null is on', () => {
    expect(run(both, [])).toEqual({ vName: 'before', vTag: 'before' });
    expect(run(`<assignNullValuesIfNoRecordsFound>true</assignNullValuesIfNoRecordsFound>${both}`, [])).toEqual({ vName: null, vTag: null });
  });

  it('asks for one record of the named fields', () => {
    const asked: unknown[] = [];
    fakeFlows([flow('Hands', `${before('vTag')}${get(to('vTag', 'Tag__c'))}${startAt('Get')}`)], { queryMany: (queries) => { asked.push(...queries); return queries.map(() => []); } }, [widget]).invoke();
    expect(asked).toMatchObject([{ limit: 1, select: [{ path: ['Id'] }, { path: ['Tag__c'] }] }]);
  });

  it('gives a checkbox to a Boolean variable', () => {
    const row = record(widget);
    setField(sobjectOf(row)!, findField(widget, 'On__c')!, boolean(true));
    expect(run(to('vOn', 'On__c'), [row], variable('vOn', 'Boolean', 'output'))).toEqual({ vOn: true });
  });

  it.each([
    ['a text field to a Number variable', to('vN', 'Tag__c'), 'gives Tag__c, a string field, to the Number variable vN'],
    ['a date field', to('vName', 'Day__c'), 'gives Day__c, a date field, to the String variable vName'],
    ['a decimal number field', to('vN', 'Count__c'), 'gives Count__c, a double field, to the Number variable vN'],
    ['a collection', to('vList', 'Name'), 'hands a field to vList'],
    ['a field of a record variable', to('vName.Tag__c', 'Name'), 'hands a field to vName.Tag__c'],
    ['two fields to one variable', to('vName', 'Name') + to('vName', 'Tag__c'), 'hands two fields to vName'],
    ['all records', `<getFirstRecordOnly>false</getFirstRecordOnly>${to('vName', 'Name')}`, 'hands fields of every record'],
    ['chosen fields beside them', `<queriedFields>Name</queriedFields>${to('vName', 'Name')}`, 'has outputAssignments and queriedFields'],
  ])('stops at %s', (_form, body, words) => {
    expect(() => run(body, [], before('vName') + variable('vN', 'Number') + variable('vList', 'String', 'own', true))).toThrow(words);
  });
});
