// The Flow runner's host for tests: a schema of the stated objects, DML and queries that are only noted down, and the records and flows to run over them.

import { parseFlowDefinition, parseXml, type FlowDefinition } from '@napex/schema';
import { findField, getField, newSObject, ref, setField, sobjectOf, string, type ApexObject, type FlowFormula, type NativeContext, type Query, type RecordFlowFailure, type RecordFlowRun, type SObjectDescribe, type Value } from '@napex/apex-model';
import { FlowRunner } from './flow-runner.ts';
import type { FlowHost, Statement } from './host.ts';

const textField = (name: string, extra = {}) => ({ name, type: 'string', createable: true, updateable: true, nillable: true, custom: true, ...extra });

export const sobjectNamed = (name: string, fields: string[] = [], extra = {}): SObjectDescribe =>
  ({ name, keyPrefix: 'a01', fields: [{ name: 'Id', type: 'id' }, textField('Name', { custom: false }), ...fields.map((f) => textField(f))], ...extra }) as unknown as SObjectDescribe;

export const widget = sobjectNamed('Widget__c', ['Tag__c']);

export function flow(name: string, body: string, processType = 'AutoLaunchedFlow'): FlowDefinition {
  const xml = `<Flow xmlns="http://soap.sforce.com/2006/04/metadata"><label>${name}</label><processType>${processType}</processType><status>Active</status>${body}</Flow>`;
  return parseFlowDefinition(parseXml(xml, `${name}.flow-meta.xml`), name);
}

export const startAt = (first: string, extra = '') => `<start><connector><targetReference>${first}</targetReference></connector>${extra}</start>`;

export const recordStart = (first: string, triggerType: 'RecordBeforeSave' | 'RecordAfterSave' | 'RecordBeforeDelete' = 'RecordAfterSave', extra = '') =>
  startAt(first, `<object>Widget__c</object><recordTriggerType>CreateAndUpdate</recordTriggerType><triggerType>${triggerType}</triggerType>${extra}`);

export const variable = (name: string, dataType = 'String', use: 'input' | 'output' | 'own' = 'own', collection = false) =>
  `<variables><name>${name}</name><dataType>${dataType}</dataType><isCollection>${collection}</isCollection><isInput>${use === 'input'}</isInput><isOutput>${use === 'output'}</isOutput></variables>`;

export const literal = (text: string) => `<stringValue>${text}</stringValue>`;
export const reference = (name: string) => `<elementReference>${name}</elementReference>`;
export const to = (name: string | undefined, connector = 'connector') => (name ? `<${connector}><targetReference>${name}</targetReference></${connector}>` : '');

export const assign = (name: string, target: string, value: string, next?: string) =>
  `<assignments><name>${name}</name><assignmentItems><assignToReference>${target}</assignToReference><operator>Assign</operator><value>${value}</value></assignmentItems>${to(next)}</assignments>`;

export function record(describe: SObjectDescribe, fields: Record<string, string> = {}): ApexObject {
  const row = newSObject(describe);
  for (const [name, value] of Object.entries(fields)) setField(sobjectOf(row)!, findField(describe, name)!, string(value));
  return row;
}

export function read(row: ApexObject, field: string): unknown {
  const s = sobjectOf(row)!;
  return (getField(s, findField(s.describe, field)!) as { v: unknown } | null)?.v ?? null;
}

export const listValue = (items: Value[]): Value => ref({ type: { name: 'List', args: [] }, fields: new Map(), native: { items } });

export const mapValue = (entries: Record<string, Value>): Value => ref({ type: { name: 'Map', args: [] }, fields: new Map(), native: Object.entries(entries).map(([k, v]) => [string(k), v]) });

const textOf = (value: Value) => (value === null ? 'null' : String((value as { v: unknown }).v));

export const textsGiven = (f: FlowFormula): Value => string(JSON.stringify(Object.fromEntries(Object.entries(f.held ?? {}).map(([name, h]) => [name, h.value() === null ? null : textOf(h.value())]))));

export function fakeFlows(definitions: FlowDefinition[], stated: Partial<FlowHost> = {}, objects: SObjectDescribe[] = [widget]) {
  const saved: { statement: Statement; rows: ApexObject[] }[] = [];
  const queried: Query[][] = [];
  const warnings: string[] = [];
  const host: FlowHost = {
    loc: undefined as never,
    census: undefined,
    checkStop: () => {},
    leavesOut: () => false,
    save: (statement, rows) => {
      saved.push({ statement, rows });
      return [];
    },
    queryMany: (queries) => {
      queried.push([...queries]);
      return queries.map(() => []);
    },
    hasOrgWideAddress: () => false,
    idsOf: () => [],
    evaluateFormula: () => null,
    clock: () => ({ date: null, datetime: null }),
    timeZone: () => 'GMT',
    userLocale: () => ({ locale: 'en_US', language: 'en_US' }),
    companyCurrency: () => 'USD',
    userId: () => null,
    userRoleField: () => null,
    sobject: (name) => objects.find((d) => d.name.toLowerCase() === name.toLowerCase()),
    sobjectByKeyPrefix: (prefix) => objects.find((d) => d.keyPrefix === prefix),
    customLabel: () => undefined,
    invocable: () => undefined,
    logEmail: () => null,
    renderEmailTemplate: () => ({ subject: null, plainTextBody: null, htmlBody: null }),
    listOf: (_object, rows) => listValue(rows.map(ref)),
    typedList: (_type, items) => listValue(items),
    entriesOf: (map) => (map as { v: { native: [Value, Value][] } }).v.native,
    textOf,
    equals: (a, b) => textOf(a) === textOf(b),
    undoneIfItFails: (work) => work(),
    warn: (message) => void warnings.push(message),
    runningTest: () => false,
    countDml: () => {},
    countDmlRows: () => {},
    ...stated,
  };
  const runner = new FlowRunner(new Map(definitions.map((d) => [d.name.toLowerCase(), d])), () => host);
  const ctx = {} as NativeContext;
  return {
    runner,
    saved,
    queried,
    warnings,
    invoke(inputs: Record<string, Value> = {}, name = definitions[0]!.name): Record<string, unknown> {
      const result = runner.invokeFlow(ctx, name, mapValue(inputs))!;
      if (result.fault) return { fault: result.fault.code };
      return Object.fromEntries([...result.outputs].map(([k, v]) => [k, v === null ? null : (v as { v: unknown }).v]));
    },
    start(inputs: Record<string, Value> = {}): ReadonlyMap<string, Value> {
      const interview = runner.newInterview(ctx, definitions[0]!.name, mapValue(inputs))!;
      runner.startInterview(ctx, interview);
      return interview.outputs!;
    },
    save(rows: ApexObject[], run: Partial<RecordFlowRun> = {}): RecordFlowFailure[] {
      return runner.runRecordFlows(ctx, { object: widget, phase: 'after', event: 'insert', flows: definitions.map((d) => d.name), rows: rows.map((r) => ({ record: r })), ...run });
    },
  };
}
