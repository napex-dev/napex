// One entry for each element the runner builds, over a fake host; the list of entries must be the list of elements.

import { describe, expect, it } from 'vitest';
import { ApexException, Decimal, decimal, ref, setField, sobjectOf, string, type ApexObject, type InvocableAction, type LoggedEmail, type Value } from '@napex/apex-model';
import { assign, fakeFlows, flow, listValue, literal, read, record, recordStart, reference, sobjectNamed, startAt, textsGiven, to, variable, widget } from '../running/fake-flow-host.ts';
import * as elements from './index.ts';

const out = variable('vOut', 'String', 'output');

const call = (actionType: string, actionName: string, body: string, next?: string) =>
  `<actionCalls><name>Call</name><actionName>${actionName}</actionName><actionType>${actionType}</actionType>${body}${to(next)}</actionCalls>`;
const input = (name: string, value: string) => `<inputParameters><name>${name}</name><value>${value}</value></inputParameters>`;
const output = (name: string, target: string) => `<outputParameters><assignToReference>${target}</assignToReference><name>${name}</name></outputParameters>`;

const shout = (requests: Value[][]): InvocableAction => ({
  inputs: [{ name: 'names', type: { name: 'String', args: [] }, required: true }],
  outputs: [],
  call: (all) => {
    requests.push(all.map((r) => r.get('names')!));
    return all.map((r) => new Map([['output', string(`${(r.get('names') as { v: string }).v}!`)]]));
  },
});

const triggering = (body: string, first: string) => flow('Triggered', `${body}${recordStart(first)}`);
const found = (rows: ReturnType<typeof record>[]) => ({ queryMany: (queries: readonly unknown[]) => queries.map(() => rows) });
const get = (next: string, extra = '') => `<recordLookups><name>Get</name><object>Widget__c</object><storeOutputAutomatically>true</storeOutputAutomatically>${extra}${to(next)}</recordLookups>`;
const where = (field: string, operator: string, value: string) => `<filters><field>${field}</field><operator>${operator}</operator><value>${value}</value></filters>`;
const tagged = `<inputAssignments><field>Tag__c</field><value>${literal('set')}</value></inputAssignments>`;

const TESTS: Record<keyof typeof elements, () => void> = {
  actionCalls() {
    const requests: Value[][] = [];
    const action = flow('Shout', `${variable('vIn', 'String', 'input')}${out}${call('apex', 'Shout', input('names', reference('vIn')) + output('output', 'vOut'))}${startAt('Call')}`);
    expect(fakeFlows([action], { invocable: () => shout(requests) }).invoke({ vIn: string('a') })).toEqual({ vOut: 'a!' });

    const saving = triggering(call('apex', 'Shout', input('names', reference('$Record.Name'))), 'Call');
    fakeFlows([saving], { invocable: () => shout(requests) }).save([record(widget, { Name: 'b' }), record(widget, { Name: 'c' })]);
    expect(requests.map((r) => r.map((v) => (v as { v: string }).v))).toEqual([['a'], ['b', 'c']]);

    const row = record(widget, { Name: 'w' });
    const made = (type: string, value: Value): InvocableAction => ({ inputs: [], outputs: [{ name: 'made', type: { name: type, args: [] }, required: false }], call: (all) => all.map(() => new Map([['made', value]])) });
    const stored = (read: string, then = assign('Put', 'vOut', reference(read))) => flow('Store', `${out}${call('apex', 'Make', '<storeOutputAutomatically>true</storeOutputAutomatically>', 'Put')}${then}${startAt('Call')}`);
    const gives = (read: string, action: InvocableAction) => fakeFlows([stored(read)], { invocable: () => action }).invoke();
    expect(gives('Call.made.Name', made('Widget__c', ref(row)))).toEqual({ vOut: 'w' });
    expect(() => gives('Call.made', made('Box', listValue([])))).toThrow('reading made, an output');
    const template = `<textTemplates><name>T</name><text>{!Call.made}</text></textTemplates>${assign('Put', 'vOut', reference('T'))}`;
    expect(() => fakeFlows([stored('', template)], { invocable: () => made('Widget__c', ref(row)) }).invoke()).toThrow('a record or a collection an Apex action stored, in a text template');
  },

  assignments() {
    const copy = flow('Copy', `${variable('vIn', 'String', 'input')}${out}${assign('Put', 'vOut', reference('vIn'))}${startAt('Put')}`);
    expect(fakeFlows([copy]).invoke({ VIN: string('hello') })).toEqual({ vOut: 'hello' });

    const add = (target: string) => `<assignments><name>Put</name><assignmentItems><assignToReference>${target}</assignToReference><operator>Add</operator><value>${reference('vIn')}</value></assignmentItems></assignments>${startAt('Put')}`;
    const text = flow('Text', `${variable('vIn', 'String', 'input')}${out}${add('vOut')}`);
    expect([fakeFlows([text]).invoke({ vIn: string('a') }), fakeFlows([text]).invoke()]).toEqual([{ vOut: 'a' }, { vOut: '' }]);
    const list = flow('List', `${variable('vIn', 'String', 'input')}${variable('vOut', 'String', 'output', true)}${add('vOut')}`);
    const added = (inputs: Record<string, Value>) => (fakeFlows([list]).invoke(inputs).vOut as { native: { items: Value[] } }).native.items;
    expect([added({ vIn: string('a') }), added({})]).toEqual([[string('a')], [null]]);
    const prefilled = (dataType: string, use: string) => `<variables><name>vOut</name><dataType>${dataType}</dataType><${use}>true</${use}><value>${literal('start-')}</value></variables>`;
    const defaulted = flow('Defaulted', `${variable('vIn', 'String', 'input')}${prefilled('String', 'isOutput')}${add('vOut')}`);
    expect(fakeFlows([defaulted]).invoke({ vIn: string('a') })).toEqual({ vOut: 'start-a' });
    const unrecorded = flow('Unrecorded', `${variable('vIn', 'String', 'input')}${prefilled('Percent', 'isOutput')}${add('vOut')}`);
    expect(() => fakeFlows([unrecorded]).invoke()).toThrow('flow Unrecorded.vOut: the default value of a Percent variable');

    const records = (name: string, use: 'input' | 'output', collection = false) => variable(name, 'SObject', use, collection).replace('</variables>', '<objectType>Widget__c</objectType></variables>');
    const item = (target: string, operator: string, value: string) => `<assignmentItems><assignToReference>${target}</assignToReference><operator>${operator}</operator><value>${value}</value></assignmentItems>`;
    const items = item('vRows', 'Add', reference('vOne')) + item('vOne.Name', 'Assign', literal('later')) + item('vRows', 'AddAtStart', reference('vOne')) + item('vRows', 'Add', reference('vNone'));
    const gather = flow('Gather', `${records('vOne', 'input')}${records('vNone', 'input', true)}${records('vRows', 'output', true)}<assignments><name>Put</name>${items}</assignments>${startAt('Put')}`);
    const gathered = (inputs: Record<string, Value>) => (fakeFlows([gather]).invoke(inputs).vRows as { native: { items: ({ v: ApexObject } | null)[] } }).native.items.map((row) => row && read(row.v, 'Name'));
    expect(gathered({ vOne: ref(record(widget, { Name: 'first' })) })).toEqual(['later', 'first']);
    expect(gathered({})).toEqual(['later', null]);
    const none = flow('None', `${records('vNone', 'input', true)}${records('vRows', 'output', true)}<assignments><name>Put</name>${item('vRows', 'Add', reference('vNone'))}</assignments>${startAt('Put')}`);
    expect((fakeFlows([none]).invoke().vRows as { native: { items: Value[] } }).native.items).toEqual([null]);
  },

  customErrors() {
    const stop = `<customErrors><name>Stop</name><customErrorMessages><errorMessage>no {!$Record.Name}</errorMessage><isFieldError>true</isFieldError><fieldSelection>tag__c</fieldSelection></customErrorMessages></customErrors>`;
    expect(fakeFlows([triggering(stop, 'Stop')]).save([record(widget, { Name: 'x' })])).toEqual([{ row: 0, errors: [{ code: 'FIELD_CUSTOM_VALIDATION_EXCEPTION', message: 'no x', fields: ['Tag__c'] }] }]);
  },

  decisions() {
    const rule = `<decisions><name>Which</name><rules><name>Yes</name><conditionLogic>and</conditionLogic><conditions><leftValueReference>vIn</leftValueReference><operator>EqualTo</operator><rightValue>${literal('YES')}</rightValue></conditions>${to('Then')}</rules>${to('Else', 'defaultConnector')}</decisions>`;
    const pick = flow('Pick', `${variable('vIn', 'String', 'input')}${out}${rule}${assign('Then', 'vOut', literal('then'))}${assign('Else', 'vOut', literal('else'))}${startAt('Which')}`);
    const flows = fakeFlows([pick]);
    expect([flows.invoke({ vIn: string('yes') }), flows.invoke({ vIn: string('no') })]).toEqual([{ vOut: 'then' }, { vOut: 'else' }]);
  },

  loops() {
    const loop = `<loops><name>Each</name><collectionReference>vIn</collectionReference><iterationOrder>Desc</iterationOrder>${to('Put', 'nextValueConnector')}</loops>`;
    const last = flow('Last', `${variable('vIn', 'String', 'input', true)}${out}${loop}${assign('Put', 'vOut', reference('Each'), 'Each')}${startAt('Each')}`);
    expect(fakeFlows([last]).invoke({ vIn: listValue([string('first'), string('second')]) })).toEqual({ vOut: 'first' });
  },

  recordCreates() {
    const make = `<recordCreates><name>Make</name><object>Widget__c</object><inputAssignments><field>Name</field><value>${reference('$Record.Name')}</value></inputAssignments></recordCreates>`;
    const flows = fakeFlows([triggering(make, 'Make')]);
    flows.save([record(widget, { Name: 'a' }), record(widget, { Name: 'b' })]);
    expect(flows.saved.map((s) => [s.statement, s.rows.map((r) => read(r, 'Name'))])).toEqual([['insert', ['a', 'b']]]);
  },

  recordDeletes() {
    const remove = `<recordDeletes><name>Delete</name><inputReference>Get</inputReference></recordDeletes>`;
    const flows = fakeFlows([flow('Remove', `${get('Delete')}${remove}${startAt('Get')}`)], found([record(widget, { Id: 'w1', Name: 'gone' })]));
    flows.invoke();
    expect(flows.saved.map((s) => [s.statement, s.rows.map((r) => read(r, 'Name'))])).toEqual([['delete', ['gone']]]);

    const own = triggering(`<recordDeletes><name>Delete</name><inputReference>$Record</inputReference></recordDeletes>`, 'Delete');
    const after = fakeFlows([own]);
    after.save([record(widget, { Id: 'w1' }), record(widget, { Id: 'w2' })]);
    expect(after.saved.map((s) => [s.statement, s.rows.map((r) => read(r, 'Id'))])).toEqual([['delete', ['w1', 'w2']]]);
    const refused = fakeFlows([own], { save: () => [{ index: 0, code: 'CODE', message: 'no' }] });
    expect(refused.save([record(widget, { Id: 'w1' }), record(widget, { Id: 'w2' })]).map((f) => [f.row, f.errors[0]!.code])).toEqual([[0, 'CODE']]);
  },

  recordLookups() {
    const lookup = get('Put', where('Name', 'EqualTo', reference('vIn')) + '<getFirstRecordOnly>true</getFirstRecordOnly>');
    const tag = flow('Read', `${variable('vIn', 'String', 'input')}${out}${lookup}${assign('Put', 'vOut', reference('Get.Tag__c'))}${startAt('Get')}`);
    const flows = fakeFlows([tag], found([record(widget, { Tag__c: 'seen' })]));
    expect(flows.invoke({ vIn: string('key') })).toEqual({ vOut: 'seen' });
  },

  recordUpdates() {
    const put = `<recordUpdates><name>Put</name><inputReference>Get</inputReference>${to('After')}${to('Caught', 'faultConnector')}</recordUpdates>`;
    const caught = flow('Caught', `${out}${get('Put', '<getFirstRecordOnly>false</getFirstRecordOnly>')}${put}${assign('After', 'vOut', literal('after'))}${assign('Caught', 'vOut', reference('$Flow.FaultMessage'))}${startAt('Get')}`);
    const rows = [record(widget, { Id: 'w1' }), record(widget, { Id: 'w2' })];
    const refused = { ...found(rows), save: () => [{ index: 1, code: 'CODE', message: 'no' }] };
    expect(fakeFlows([caught], refused).invoke()).toEqual({ vOut: expect.stringMatching(/^The flow tried to update these records: w2\. This error occurred: CODE: no\. /) });
    expect(fakeFlows([caught], found(rows)).invoke()).toEqual({ vOut: 'after' });
    expect(fakeFlows([caught], found([record(widget)])).invoke()).toEqual({ vOut: 'If you use a record variable to update or delete records, the ID value in the variable must be populated.' });

    const own = `<recordUpdates><name>Put</name><inputReference>$Record</inputReference>${tagged}</recordUpdates>`;
    const before = fakeFlows([triggering(own, 'Put')]);
    const row = record(widget);
    before.save([row], { phase: 'before' });
    expect([read(row, 'Tag__c'), before.saved]).toEqual(['set', []]);

    const after = fakeFlows([triggering(own, 'Put')]);
    after.save([record(widget)]);
    expect(after.saved.map((s) => [s.statement, s.rows.map((r) => read(r, 'Tag__c'))])).toEqual([['update', ['set']]]);

    const filtered = `<recordUpdates><name>Put</name><object>Widget__c</object>${where('Name', 'EqualTo', literal('hit'))}${tagged}</recordUpdates>`;
    const matched = record(widget);
    const query = fakeFlows([triggering(filtered, 'Put')], found([matched]));
    query.save([record(widget)]);
    expect(query.saved.map((s) => [s.statement, s.rows.map((r) => read(r, 'Tag__c'))])).toEqual([['update', ['set']]]);

    const onlyIf = (input: string, operator: string, value: string) => `<recordUpdates><name>Put</name><inputReference>${input}</inputReference>${where('Name', operator, value)}${tagged}</recordUpdates>`;
    const written = (name: string | undefined) => {
      const flows = fakeFlows([triggering(onlyIf('$Record', 'NotEqualTo', literal('hit')), 'Put')]);
      flows.save([record(widget, { Id: 'w1', ...(name !== undefined && { Name: name }) })]);
      return flows.saved.map((s) => s.rows.map((r) => [read(r, 'Id'), read(r, 'Tag__c')]));
    };
    expect([written('miss'), written(undefined), written('HIT')]).toEqual([[[['w1', 'set']]], [[['w1', 'set']]], []]);

    const then = (name: string, field: string, next?: string) => `<recordUpdates><name>${name}</name><inputReference>$Record</inputReference>${where(field, 'IsNull', '<booleanValue>true</booleanValue>')}<inputAssignments><field>${field}</field><value>${literal(name)}</value></inputAssignments>${to(next)}</recordUpdates>`;
    const two = fakeFlows([triggering(`${then('A', 'Name', 'B')}${then('B', 'Tag__c')}`, 'A')]);
    two.save([record(widget, { Id: 'w1' }), record(widget, { Id: 'w2', Name: 'kept' })]);
    expect(two.saved.map((s) => s.rows.map((r) => read(r, 'Id')))).toEqual([['w1'], ['w1', 'w2']]);
    const again = fakeFlows([triggering(`${then('A', 'Name', 'B')}${then('B', 'Name')}`, 'A')]);
    expect(() => again.save([record(widget, { Id: 'w1' })])).toThrow('a filter on Name, a field of $Record that the flow updated before');

    const lookupTo = (name: string, referenceTo: string, relationshipName: string) => ({ ...widget.fields[1]!, name, type: 'reference', referenceTo: [referenceTo], relationshipName });
    const boxed = { ...widget, fields: [...widget.fields, lookupTo('Box__c', 'Box__c', 'Box__r')] } as typeof widget;
    const box = sobjectNamed('Box__c', ['Tag__c'], { childRelationships: [{ childSObject: 'Widget__c', field: 'Box__c', relationshipName: 'Widgets__r' }] });
    const related = (input: string, rows: ReturnType<typeof record>[], started: ReturnType<typeof record>[], object: typeof widget) => {
      const body = `<recordUpdates><name>Put</name><inputReference>${input}</inputReference><inputAssignments><field>Tag__c</field><value><elementReference>$Record.Name</elementReference></value></inputAssignments></recordUpdates>`;
      const flows = fakeFlows([triggering(body, 'Put')], found(rows), [boxed, box]);
      flows.save(started, { object });
      return flows.saved.map((s) => s.rows.map((r) => read(r, 'Tag__c')));
    };
    const boxes = [record(box, { Id: 'b1' })];
    const inBox = (name: string) => record(boxed, { Name: name, Box__c: 'b1' });
    expect(related('$Record.Box__r', boxes, [inBox('a'), inBox('b'), inBox('a')], boxed)).toEqual([['a', 'b']]);
    expect(related('$Record.Box__r', boxes, [record(boxed, { Name: 'none' })], boxed)).toEqual([]);
    expect(related('$Record.Widgets__r', [record(boxed, { Id: 'w1' }), record(boxed, { Id: 'w2' })], [record(box, { Id: 'b1', Name: 'n' })], box)).toEqual([['n', 'n']]);

    const removed = (rows: ReturnType<typeof record>[], started: ReturnType<typeof record>[]) => {
      const gone = onlyIf('$Record.Box__r', 'EqualTo', '<booleanValue>true</booleanValue>');
      const flows = fakeFlows([flow('Removed', `${gone}${recordStart('Put', 'RecordBeforeDelete')}`)], found(rows), [boxed, box]);
      flows.save(started, { object: boxed, phase: 'before' });
      return flows.saved.map((s) => s.rows.map((r) => read(r, 'Tag__c')));
    };
    expect([removed(boxes, [inBox('a'), inBox('b')]), removed([], [inBox('a')]), removed(boxes, [record(boxed, { Name: 'none' })])]).toEqual([[['set']], [], []]);
  },

  subflows() {
    const child = flow('Child', `${variable('vIn', 'String', 'input')}${out}${assign('Put', 'vOut', reference('vIn'))}${startAt('Put')}`);
    const calls = `<subflows><name>Call</name><flowName>Child</flowName><inputAssignments><name>vIn</name><value>${reference('vNote')}</value></inputAssignments><outputAssignments><assignToReference>vOut</assignToReference><name>vOut</name></outputAssignments></subflows>`;
    const outer = flow('Outer', `${variable('vNote', 'String', 'input')}${out}${calls}${startAt('Call')}`);
    expect(fakeFlows([outer, child]).invoke({ vNote: string('hi') })).toEqual({ vOut: 'hi' });

    const own = calls.replace(/<outputAssignments>.*<\/outputAssignments>/, `<storeOutputAutomatically>true</storeOutputAutomatically>${to('Put')}`);
    const reads = flow('Reads', `${variable('vNote', 'String', 'input')}${out}${own}${assign('Put', 'vOut', reference('Call.vOut'))}${startAt('Call')}`);
    expect([fakeFlows([reads, child]).invoke({ vNote: string('own') }), fakeFlows([reads, child]).invoke()]).toEqual([{ vOut: 'own' }, { vOut: null }]);
    const amount = flow('Amount', `${variable('oSum', 'Currency', 'output').replace('</variables>', `<value><numberValue>5</numberValue></value></variables>`)}`);
    const shows = flow('Shows', `${out}<subflows><name>Call</name><flowName>Amount</flowName><storeOutputAutomatically>true</storeOutputAutomatically>${to('Put')}</subflows><textTemplates><name>T</name><text>{!Call.oSum}</text></textTemplates>${assign('Put', 'vOut', reference('T'))}${startAt('Call')}`);
    expect(() => fakeFlows([shows, amount]).invoke()).toThrow('flow Shows.Put: oSum, a Currency, in a text template');
  },
};

describe('the flow elements', () => {
  it('each have a test here', () => {
    expect(Object.keys(TESTS).sort()).toEqual(Object.keys(elements).sort());
  });

  for (const [kind, test] of Object.entries(TESTS)) it(kind, test);
});

describe('an element the runner cannot run', () => {
  const stops = (definition: ReturnType<typeof flow>, others: ReturnType<typeof flow>[] = [], stated = {}) => () => fakeFlows([definition, ...others], stated, [widget, sobjectNamed('Gadget__c')]).invoke();
  const saving = (body: string, first: string, stated = {}) => () => fakeFlows([triggering(body, first)], stated).save([record(widget)]);

  it('is a gap naming flow and element when an interview reaches it, and not before', () => {
    const screens = '<screens><name>Later</name></screens>';
    expect(stops(flow('Reaches', `${out}${screens}${startAt('Later')}`))).toThrow('flow Reaches.Later: element screens');
    expect(fakeFlows([flow('Skips', `${out}${assign('Put', 'vOut', literal('x'))}${screens}${startAt('Put')}`)]).invoke()).toEqual({ vOut: 'x' });
  });

  it.each<[string, () => unknown, string]>([
    ['an operator of Update Records', saving(`<recordUpdates><name>Upd</name><object>Widget__c</object>${where('Name', 'WasSet', literal('w'))}${tagged}</recordUpdates>`, 'Upd'), 'flow Triggered.Upd: filter operator WasSet'],
    ['a class without an @InvocableMethod', saving(call('apex', 'Missing_Class', ''), 'Call'), "flow Triggered.Call: Apex class Missing_Class has no @InvocableMethod in the project's source"],
    ['Send Email without an address', saving(call('emailSimple', 'emailSimple', input('emailSubject', literal('s'))), 'Call'), 'flow Triggered.Call: Send Email without an address'],
    ['Send Email that logs an email without a body', saving(call('emailSimple', 'emailSimple', input('emailAddresses', literal('a@b.co')) + input('sendRichBody', '<booleanValue>true</booleanValue>') + input('logEmailOnSend', '<booleanValue>true</booleanValue>')), 'Call'), 'flow Triggered.Call: Send Email that logs an email without a subject or a body'],
    ['Send Email that logs an email from the default workflow user', saving(call('emailSimple', 'emailSimple', input('emailAddresses', literal('a@b.co')) + input('senderType', literal('DefaultWorkflowUser')) + input('logEmailOnSend', '<booleanValue>true</booleanValue>')), 'Call'), 'flow Triggered.Call: Send Email that logs an email from another sender'],
    ['an email alert the source lacks', saving(call('emailAlert', 'Widget__c.Missing', ''), 'Call'), "flow Triggered.Call: email alert Widget__c.Missing is not in the project's source"],
    ['a loop that names its own variable for the item', stops(flow('Outer', `<loops><name>Each</name><assignNextValueToReference>vItem</assignNextValueToReference></loops>${startAt('Each')}`)), 'flow Outer.Each: Loop with assignNextValueToReference of anything but a record variable'],
    ['a subflow that is not in the source', stops(flow('Outer', `<subflows><name>Call</name><flowName>Gone</flowName></subflows>${startAt('Call')}`)), 'flow Outer.Call: subflow Gone is not in the source'],
    ['a screen flow as a subflow', stops(flow('Outer', `<subflows><name>Call</name><flowName>Screen</flowName></subflows>${startAt('Call')}`), [flow('Screen', '', 'Flow')]), 'subflow Screen of the process type Flow, which the org does not deploy'],
    ['a record-triggered subflow', stops(flow('Outer', `<subflows><name>Call</name><flowName>Rec</flowName></subflows>${startAt('Call')}`), [flow('Rec', recordStart('x'))]), 'subflow Rec is a RecordAfterSave flow, which the org does not deploy'],
  ])('is a gap for %s', (_, run, message) => {
    expect(run).toThrow(message);
  });

  it('is a gap for an action in a before-save flow', () => {
    const flows = fakeFlows([flow('Calls', call('apex', 'Act', '') + recordStart('Call', 'RecordBeforeSave'))]);
    expect(() => flows.save([record(widget)], { phase: 'before' })).toThrow('flow Calls.Call: an action in a before-save flow');
  });

  it('logs an email from the org-wide address it names', () => {
    const logged: LoggedEmail[] = [];
    const inputs = { emailAddresses: 'a@b.co', emailSubject: 's', emailBody: 'b', senderType: 'OrgWideEmailAddress', senderAddress: 'shared@example.com' };
    const body = Object.entries(inputs).map(([name, value]) => input(name, literal(value))).join('') + input('logEmailOnSend', '<booleanValue>true</booleanValue>');
    fakeFlows([flow('Mails', call('emailSimple', 'emailSimple', body) + startAt('Call'))], { logEmail: (mail) => (logged.push(mail), null) }).invoke();
    expect(logged).toEqual([{ addresses: ['a@b.co'], recipientId: null, relatedId: null, orgWideAddress: 'shared@example.com', subject: 's', body: 'b' }]);
  });

  const logged = (inputs: Record<string, string>) => {
    const mails: LoggedEmail[] = [];
    const body = Object.entries(inputs).map(([name, value]) => input(name, literal(value))).join('') + input('logEmailOnSend', '<booleanValue>true</booleanValue>');
    fakeFlows([flow('Mails', call('emailSimple', 'emailSimple', body) + startAt('Call'))], { logEmail: (mail) => (mails.push(mail), null) }).invoke();
    return mails;
  };

  it('logs a template that no useEmailTemplate names, to an address, with copies', () => {
    expect(logged({ emailAddresses: 'a@b.co', emailTemplateId: '00X1', recipientId: '0031', ccRecipientAddressList: 'c@b.co', bccRecipientAddressList: '' })).toEqual([{ addresses: ['a@b.co'], recipientId: '0031', relatedId: null, cc: 'c@b.co', templateId: '00X1' }]);
  });

  it('logs a rich text body with its line breaks', () => {
    expect(logged({ emailAddresses: 'a@b.co', emailSubject: 's', emailBody: 'b', sendRichBody: 'True', useLineBreaks: 'True' })).toEqual([{ addresses: ['a@b.co'], recipientId: null, relatedId: null, subject: 's', body: 'b', richText: { lineBreaks: true } }]);
  });

  it('hands the fault path the refusal of a CC address', () => {
    const body = input('emailAddresses', literal('a@b.co')) + input('emailSubject', literal('s')) + input('emailBody', literal('a')) + input('ccRecipientAddressList', literal('nope')) + to('Caught', 'faultConnector');
    const flows = fakeFlows([flow('Mails', `${out}${call('emailSimple', 'emailSimple', body)}${assign('Caught', 'vOut', reference('$Flow.FaultMessage'))}${startAt('Call')}`)]);
    expect(flows.invoke()).toEqual({ vOut: 'One or more email addresses failed validation\n' });
  });

  it('sends no email alert whose template the source lacks', () => {
    const emailAlerts = [{ name: 'Mail', template: 'unfiled$public/Gone', templateInSource: false }];
    const flows = fakeFlows([flow('Mails', call('emailAlert', 'Widget__c.Mail', '') + startAt('Call'))], {}, [sobjectNamed('Widget__c', [], { emailAlerts })]);
    expect(() => flows.invoke()).toThrow("email template unfiled$public/Gone of email alert Widget__c.Mail is not in the project's source");
  });
});

describe('a custom notification', () => {
  const type = '0ML000000000001GAA';
  const me = '005000000000001AAA';
  const vars = `${variable('vType', 'String', 'input')}${variable('vTo', 'String', 'input', true)}${variable('vTarget', 'String', 'input')}${variable('vBody', 'String', 'input')}${out}${variable('vMsg', 'String', 'output')}`;
  const inputs = input('customNotifTypeId', reference('vType')) + input('recipientIds', reference('vTo')) + input('title', literal('t')) + input('body', reference('vBody')) + input('targetId', reference('vTarget'));
  const notify = (extra = '') => flow('Notifies', `${vars}${call('customNotificationAction', 'customNotificationAction', inputs + extra + to('Caught', 'faultConnector'), 'Put')}${assign('Put', 'vOut', literal('after'))}${assign('Caught', 'vMsg', reference('$Flow.FaultMessage'))}${startAt('Call')}`);
  const stored: Record<string, string[]> = { CustomNotificationType: [type], User: [me] };
  const run = (given: Record<string, Value> = {}, held = stored) =>
    fakeFlows([notify()], { idsOf: (object) => held[object] ?? [] }, [sobjectNamed('Account', [], { keyPrefix: '001' }), sobjectNamed('User', [], { keyPrefix: '005' })]).invoke({ vType: string(type), vTo: listValue([string(me)]), vTarget: string('001000000000001AAA'), vBody: string('b'), ...given });
  const failed = (message: string) => ({ vOut: null, vMsg: `${message}\n` });

  it('sends nothing, and the flow goes on', () => {
    expect(run()).toEqual({ vOut: 'after', vMsg: null });
  });

  it.each<[string, Record<string, Value>, string]>([
    ['no type', { vType: null }, 'Missing required input parameter: customNotifTypeId'],
    ['a blank body', { vBody: string(' ') }, 'Missing required input parameter: body'],
    ['a wrong recipient and a wrong target', { vTo: listValue([string('nobody')]), vTarget: string('nope') }, 'Invalid parameter value for: recipientIds'],
    ['a type the org does not hold', { vType: string('0ML000000000001AAA') }, 'Invalid parameter value for: customNotifTypeId'],
    ['no recipients', { vTo: null }, 'Missing required input parameter: recipientIds'],
    ['an empty collection', { vTo: listValue([]) }, 'Missing parameter: recipientIds'],
    ['one recipient that is no user', { vTo: listValue([string(me), string('nobody')]) }, 'Invalid parameter value for: recipientIds'],
    ['an account', { vTo: listValue([string('001000000000001AAA')]) }, 'Enable Account Team Selling to send notifications to account team'],
    ['a target that is no Id', { vTarget: string('nope') }, 'Invalid parameter value for: targetId'],
    ['no target', { vTarget: null }, "You can't send a custom notification without a navigation target. Specify either a Target ID or Target Page Reference on the Send Custom Notification action."],
  ])('hands the fault path the org message for %s', (_, given, message) => {
    expect(run(given)).toEqual(failed(message));
  });

  it('is a gap for two wrong inputs whose order is not recorded', () => {
    expect(() => run({ vType: string('x'), vTarget: null })).toThrow('flow Notifies.Call: a custom notification with a wrong type beside another wrong input');
  });

  it('is a gap where the run holds no notification type to know the constant by', () => {
    expect(() => run({}, { User: [me] })).toThrow(`flow Notifies.Call: the notification type ${type}, of which the project's data holds none`);
  });

  it('is a gap for an input it does not take', () => {
    const flows = fakeFlows([notify(input('targetPageRef', literal('{}')))]);
    expect(() => flows.invoke()).toThrow('flow Notifies.Call: Send Custom Notification with the input targetPageRef');
  });
});

describe('a required @InvocableVariable input that is null', () => {
  it('fails the flow with a FlowException', () => {
    const flows = fakeFlows([flow('Shout', `${variable('vIn')}${call('apex', 'Shout', input('names', reference('vIn')))}${startAt('Call')}`)], { invocable: () => shout([]) });
    expect(() => flows.invoke()).toThrow(ApexException);
  });
});

describe('a formula that reads no record', () => {
  it('is evaluated for an autolaunched flow, with no object', () => {
    const formulas = `<formulas><name>fText</name><dataType>String</dataType><expression>"a" &amp; "b"</expression></formulas>`;
    const flows = fakeFlows([flow('Adds', `${out}${formulas}${assign('Put', 'vOut', reference('fText'))}${startAt('Put')}`)], { evaluateFormula: (f) => string(`${f.object?.name ?? 'no object'}: ${f.expression}`) });
    expect(flows.invoke()).toEqual({ vOut: 'no object: "a" & "b"' });
  });

  it('is handed the text variables it names, one with no value as empty text', () => {
    const formulas = `<formulas><name>fText</name><dataType>String</dataType><expression>{!vIn} &amp; {!vNone}</expression></formulas>`;
    const flows = fakeFlows([flow('Reads', `${variable('vIn', 'String', 'input')}${variable('vNone')}${out}${formulas}${assign('Put', 'vOut', reference('fText'))}${startAt('Put')}`)], { evaluateFormula: textsGiven });
    expect(flows.invoke({ vIn: string('a') })).toEqual({ vOut: '{"vin":"a","vnone":""}' });
  });
});

describe('a sum of a saved field', () => {
  const counted = { ...widget, fields: [...widget.fields, { ...widget.fields[1]!, name: 'Num__c', type: 'double', scale: 2 }] } as typeof widget;
  const numberVariable = (name: string, value = '') => `<variables><name>${name}</name><dataType>Number</dataType><isCollection>false</isCollection><isInput>false</isInput><isOutput>false</isOutput><scale>2</scale>${value}</variables>`;
  const held = numberVariable('vSum', '<value><numberValue>0</numberValue></value>') + numberVariable('vCopy') + `<formulas><name>fx</name><dataType>Number</dataType><expression>2</expression><scale>2</scale></formulas>`;
  const add = (value: string, next: string) => assign('Add', 'vSum', reference(value), next).replace('<operator>Assign<', '<operator>Add<');
  const stop = '<customErrors><name>Stop</name><customErrorMessages><errorMessage>met</errorMessage><isFieldError>false</isFieldError></customErrorMessages></customErrors>';
  const decide = (operator: string, right = 'vSum') => `<decisions><name>Which</name><rules><name>Yes</name><conditionLogic>and</conditionLogic><conditions><leftValueReference>$Record.Name</leftValueReference><operator>${operator}</operator><rightValue>${reference(right)}</rightValue></conditions>${to('Stop')}</rules></decisions>`;
  const run = (body: string) => {
    const row = record(counted, { Name: '5.00' });
    setField(sobjectOf(row)!, counted.fields.at(-1)!, decimal(Decimal.parse('5')));
    return fakeFlows([triggering(held + body, 'Add')], { evaluateFormula: () => decimal(Decimal.parse('2')) }, [counted]).save([row], { object: counted });
  };

  it.each(['StartsWith', 'EndsWith'])('is compared as text by %s', (operator) => {
    expect(run(add('$Record.Num__c', 'Which') + decide(operator) + stop)).toMatchObject([{ errors: [{ message: 'met' }] }]);
  });

  it.each([
    ['of a copy', add('$Record.Num__c', 'Copy') + assign('Copy', 'vCopy', reference('vSum'), 'Which') + decide('StartsWith', 'vCopy')],
    ['of a second sum', add('$Record.Num__c', 'Again') + add('$Record.Num__c', 'Which').replace('<name>Add<', '<name>Again<') + decide('StartsWith')],
    ['of a sum with a formula', add('fx', 'Which') + decide('StartsWith')],
  ])('stops with a Gap where a condition needs the text %s', (_, body) => {
    expect(() => run(body + stop)).toThrow(/flow Triggered\.Which: condition StartsWith with the number .*, whose text no recording gives/);
  });

  it('is compared as a number', () => {
    expect(run(add('$Record.Num__c', 'Which') + `<decisions><name>Which</name><rules><name>Yes</name><conditionLogic>and</conditionLogic><conditions><leftValueReference>vSum</leftValueReference><operator>EqualTo</operator><rightValue><numberValue>5</numberValue></rightValue></conditions>${to('Stop')}</rules></decisions>` + stop)).toMatchObject([{ errors: [{ message: 'met' }] }]);
  });
});

describe('a text constant', () => {
  const constant = (text: string) => `<constants><name>WORD</name><dataType>String</dataType><value><stringValue>${text}</stringValue></value></constants>`;
  const make = `<recordCreates><name>Make</name><object>Widget__c</object><inputAssignments><field>Tag__c</field><value>${reference('word')}</value></inputAssignments></recordCreates>`;
  const created = (text: string) => {
    const flows = fakeFlows([triggering(constant(text) + make, 'Make')]);
    flows.save([record(widget)]);
    return flows.saved[0]!.rows.map((r) => read(r, 'Tag__c'));
  };

  it('is the value of a field, and of none when it is empty', () => {
    expect([created('held'), created('')]).toEqual([['held'], [null]]);
  });

  it('is the value of a field assigned on a record', () => {
    const flows = fakeFlows([triggering(constant('held') + assign('Put', '$Record.Tag__c', reference('WORD')), 'Put')]);
    const row = record(widget);
    flows.save([row], { phase: 'before' });
    expect(read(row, 'Tag__c')).toBe('held');
  });

  it('stops with a Gap where the field would save its line break or the space around it differently', () => {
    expect(() => created('two\nlines')).toThrow('a constant with a line break, written to the field Tag__c');
    const padded = flow('Padded', constant(' held ') + assign('Put', '$Record.Tag__c', reference('WORD')) + recordStart('Put', 'RecordBeforeSave'));
    expect(() => fakeFlows([padded]).save([record(widget)], { phase: 'before' })).toThrow('a constant with space around it');
  });

  it('is the input of an Apex action as its text, also when that is empty', () => {
    const requests: Value[][] = [];
    const act = (text: string, required: boolean) => {
      const action = shout(requests);
      const invocable = () => ({ ...action, inputs: [{ ...action.inputs[0]!, required }] });
      fakeFlows([flow('Act', constant(text) + call('apex', 'Shout', input('names', reference('WORD'))) + startAt('Call'))], { invocable }).invoke();
    };
    act('held', true);
    act('', false);
    expect(requests).toEqual([[string('held')], [string('')]]);
    expect(() => act('', true)).toThrow('an empty constant given to the required input names');
  });

  it('stops with a Gap when it is assigned to a variable, or is of another type', () => {
    const put = (body: string) => () => fakeFlows([flow('Put', body + out + assign('Put', 'vOut', reference('WORD')) + startAt('Put'))]).invoke();
    expect(put(constant('held'))).toThrow('flow Put.Put: reference to WORD');
    const flag = '<constants><name>WORD</name><dataType>Boolean</dataType><value><booleanValue>true</booleanValue></value></constants>';
    expect(() => fakeFlows([triggering(flag + make, 'Make')]).save([record(widget)])).toThrow('reference to word');
  });
});
