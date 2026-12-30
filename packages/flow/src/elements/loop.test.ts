import { describe, expect, it } from 'vitest';
import { ref, string, type ApexObject, type Value } from '@napex/apex-model';
import { fakeFlows, flow, listValue, literal, read, record, reference, startAt, to, variable, widget } from '../running/fake-flow-host.ts';

const records = (name: string, collection = true) => `<variables><name>${name}</name><dataType>SObject</dataType><objectType>Widget__c</objectType><isCollection>${collection}</isCollection><isInput>true</isInput><isOutput>true</isOutput></variables>`;
const loop = (extra = '') => `<loops><name>Each</name><collectionReference>vRows</collectionReference><iterationOrder>Asc</iterationOrder>${extra}${to('In', 'nextValueConnector')}</loops>`;
const item = (target: string, value: string, operator = 'Assign') => `<assignmentItems><assignToReference>${target}</assignToReference><operator>${operator}</operator><value>${value}</value></assignmentItems>`;
const within = (...items: string[]) => `<assignments><name>In</name>${items.join('')}${to('Each')}</assignments>`;

function run(body: string) {
  const flows = fakeFlows([flow('Loops', `${records('vRows')}${variable('vOut', 'String', 'output')}${body}${startAt('Each')}`)]);
  const rows = ['a', 'b'].map((name) => record(widget, { Name: name }));
  const list = listValue(rows.map(ref));
  const outputs = flows.start({ vRows: list });
  return { rows, list, outputs };
}

const itemsIn = (v: Value): ApexObject[] => (v as unknown as { v: { native: { items: { v: ApexObject }[] } } }).v.native.items.map((i) => i.v);
const recordIn = (v: Value): ApexObject => (v as unknown as { v: ApexObject }).v;
const names = (rows: ApexObject[]) => rows.map((r) => read(r, 'Name'));

describe('a write to a field of a loop item', () => {
  const written = () => run(`${records('vNew')}${loop()}${within(item('Each.Name', literal('changed')), item('vOut', reference('Each.Name'), 'Add'), item('vNew', reference('Each'), 'Add'), item('Each.Name', literal('late')))}`);

  it('is seen by a read of the item and by an add made after it, and reaches no record of the caller', () => {
    const { rows, outputs } = written();
    expect(outputs.get('vout')).toEqual(string('changedchanged'));
    expect(names(itemsIn(outputs.get('vnew')!))).toEqual(['changed', 'changed']);
    expect(names(rows)).toEqual(['a', 'b']);
  });

  it('leaves the list handed back a new one that holds the records given', () => {
    const { rows, list, outputs } = written();
    expect(outputs.get('vrows')).not.toBe(list);
    expect(itemsIn(outputs.get('vrows')!)).toEqual(rows);
    expect(itemsIn(outputs.get('vrows')!)[0]).toBe(rows[0]);
  });
});

describe('a loop that names a record variable for its item', () => {
  const named = (...items: string[]) => run(`${records('vCur', false)}${loop('<assignNextValueToReference>vCur</assignNextValueToReference>')}${within(item('vOut', reference('vCur.Name'), 'Add'), ...items)}`);

  it('empties the variable after the last item when no item was written', () => {
    const { outputs } = named();
    expect([outputs.get('vout'), outputs.get('vcur')]).toEqual([string('ab'), null]);
  });

  it('leaves the variable the record the last write made, which is not the record given', () => {
    const { rows, outputs } = named(item('vCur.Name', literal('w')));
    expect(read(recordIn(outputs.get('vcur')!), 'Name')).toBe('w');
    expect(names(rows)).toEqual(['a', 'b']);
  });

  it('keeps that record when later items are read and not written', () => {
    const decide = `<decisions><name>Which</name><rules><name>First</name><conditions><leftValueReference>vCur.Name</leftValueReference><operator>EqualTo</operator><rightValue>${literal('a')}</rightValue></conditions>${to('In')}</rules>${to('Each', 'defaultConnector')}</decisions>`;
    const { outputs } = run(`${records('vCur', false)}${loop('<assignNextValueToReference>vCur</assignNextValueToReference>').replace(to('In', 'nextValueConnector'), to('Which', 'nextValueConnector'))}${decide}${within(item('vCur.Tag__c', literal('w')))}`);
    expect(read(recordIn(outputs.get('vcur')!), 'Name')).toBe('a');
  });

  it('hands the variable back the record it held before the loop', () => {
    const held = record(widget, { Name: 'z' });
    const flows = fakeFlows([flow('Loops', `${records('vRows')}${records('vCur', false)}${loop('<assignNextValueToReference>vCur</assignNextValueToReference>')}${within()}${startAt('Each')}`)]);
    expect(recordIn(flows.start({ vRows: listValue([ref(record(widget))]), vCur: ref(held) }).get('vcur')!)).toBe(held);
  });

  it('is a gap when the flow also assigns the variable as a whole', () => {
    expect(() => named(item('vCur', reference('Each')))).toThrow('flow Loops.Each: Loop with assignNextValueToReference to vCur, which the flow also assigns as a whole');
  });
});
