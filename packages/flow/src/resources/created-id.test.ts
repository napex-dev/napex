import { describe, expect, it } from 'vitest';
import { findField, setField, sobjectOf, string, type ApexObject } from '@napex/apex-model';
import type { FlowHost } from '../running/host.ts';
import { assign, fakeFlows, flow, literal, read, record, recordStart, reference, startAt, sobjectNamed, textsGiven, to, variable, widget } from '../running/fake-flow-host.ts';

const ID = 'a01000000000001AAA';
const WAS_FALSE = 'Value of class java.lang.Boolean is not a ValueType: STRING';

const setId = (row: ApexObject) => setField(sobjectOf(row)!, findField(widget, 'Id')!, string(ID));
const works: Partial<FlowHost> = { save: (_, rows) => (rows.forEach(setId), []) };
const fails: Partial<FlowHost> = {
  save: () => [{ index: 0, code: 'REQUIRED_FIELD_MISSING', message: 'refused' }],
};

const make = `<recordCreates><name>Make</name><object>Widget__c</object><storeOutputAutomatically>true</storeOutputAutomatically>${to('Use')}${to('Use', 'faultConnector')}</recordCreates>`;
const vOut = variable('vOut', 'String', 'output');
const formula = `<formulas><name>fText</name><dataType>String</dataType><expression>LEFT({!Make}, 3)</expression></formulas>`;
const template = `<textTemplates><name>tText</name><isViewedAsPlainText>true</isViewedAsPlainText><text>[{!Make}]</text></textTemplates>`;
const when = (left: string, operator: string, right: string) =>
  `<decisions><name>Use</name><rules><name>Yes</name><conditionLogic>and</conditionLogic><conditions><leftValueReference>${left}</leftValueReference><operator>${operator}</operator><rightValue>${right}</rightValue></conditions>${to('Then')}</rules></decisions>${assign('Then', 'vOut', literal('met'))}`;

const run = (body: string, host: Partial<FlowHost>, first = 'Make') =>
  fakeFlows([flow('Makes', make + vOut + body + startAt(first))], { evaluateFormula: textsGiven, ...host }).invoke();

const READERS: Record<string, [body: string, made: string, before: string | null]> = {
  'a text variable': [assign('Use', 'vOut', reference('Make')), ID, null],
  'a text template': [template + assign('Use', 'vOut', reference('tText')), `[${ID}]`, '[]'],
  'a formula': [formula + assign('Use', 'vOut', reference('fText')), `{"make":"${ID}"}`, '{"make":""}'],
  'a condition': [when('Make', 'NotEqualTo', literal('x')), 'met', 'met'],
};

describe('the element that created a record, read by its name', () => {
  it.each(Object.entries(READERS))('is the Id in %s', (_name, [body, made]) => {
    expect(run(body, works)).toEqual({ vOut: made });
  });

  it.each(Object.entries(READERS))('is empty in %s before the create has run', (_name, [body, , before]) => {
    expect(run(body, works, 'Use')).toEqual({ vOut: before });
  });

  it.each(Object.entries(READERS))('fails %s after the fault path', (_name, [body]) => {
    expect(() => run(body, fails)).toThrow(WAS_FALSE);
  });

  it('goes into a field of the next record', () => {
    const child = `<recordCreates><name>Use</name><object>Widget__c</object><inputAssignments><field>Tag__c</field><value>${reference('Make')}</value></inputAssignments></recordCreates>`;
    const tags: unknown[] = [];
    run(child, { save: (_, rows) => (rows.forEach((row) => { tags.push(read(row, 'Tag__c')); setId(row); }), []) });
    expect(tags).toEqual([null, ID]);
  });

  it('fails a formula only when the formula reaches it', () => {
    expect(run(formula + assign('Use', 'vOut', reference('fText')), { ...fails, evaluateFormula: () => string('a') })).toEqual({ vOut: 'a' });
  });

  it('is a Gap in a formula with a CASE after the fault path, where an org reads every branch', () => {
    const cased = formula.replace('LEFT({!Make}, 3)', 'CASE(1, 1, "a", {!Make})');
    expect(() => run(cased + assign('Use', 'vOut', reference('fText')), fails)).toThrow('formula fText with a CASE and the record that Make failed to create');
  });

  it('holds what an assignment writes over it after the fault path', () => {
    expect(run(assign('Use', 'Make', literal('x'), 'Then') + assign('Then', 'vOut', reference('Make')), fails)).toEqual({ vOut: 'x' });
  });

  it.each(['StartsWith', 'EndsWith', 'Contains'])('is a Gap in %s after the fault path, which crashes an org', (operator) => {
    const body = when('Make', operator, literal('a01'));
    expect(() => run(body, fails)).toThrow(`flow Makes.Use: condition ${operator} on the record that Make failed to create`);
  });

  it('is a Gap after the fault path in a flow that runs for a record', () => {
    const triggered = flow('Makes', make + vOut + assign('Use', 'vOut', reference('Make')) + recordStart('Make'));
    expect(() => fakeFlows([triggered], fails).save([record(widget)])).toThrow('flow Makes.Use: the record that Make failed to create, in a flow that runs for a record');
  });
});

describe('the element that published a platform event, which holds no Id', () => {
  const event = { ...sobjectNamed('Ping__e'), fields: sobjectNamed('Ping__e').fields.slice(1) };
  const publish = (extra: string) => `<recordCreates><name>Make</name><object>Ping__e</object>${extra}${to('Use')}</recordCreates>`;
  const published = (body: string, extra = '<storeOutputAutomatically>true</storeOutputAutomatically>') =>
    fakeFlows([flow('Pings', publish(extra) + vOut + body + startAt('Make'))], {}, [event]);

  it('runs when nothing reads it', () => {
    expect(published(assign('Use', 'vOut', literal('sent'))).invoke()).toEqual({ vOut: 'sent' });
  });

  it('is a Gap where the flow reads it', () => {
    expect(() => published(assign('Use', 'vOut', reference('Make'))).invoke()).toThrow('flow Pings.Use: the record that Make published as a platform event');
  });

  it('is a Gap where the flow assigns its Id', () => {
    expect(() => published(assign('Use', 'vOut', literal('sent')), '<assignRecordIdToReference>vOut</assignRecordIdToReference>').invoke()).toThrow('flow Pings.Make: the Id of a published platform event');
  });
});
