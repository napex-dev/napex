// The steps `napex gaps` lists are the ones a run stops at.

import { describe, expect, it } from 'vitest';
import { assign, fakeFlows, flow, literal, record, recordStart, reference, startAt, variable, widget } from './fake-flow-host.ts';
import { unbuiltSteps } from './unbuilt-steps.ts';

const listed = (...definitions: ReturnType<typeof flow>[]) => unbuiltSteps(new Map(definitions.map((d) => [d.name.toLowerCase(), d])), definitions[0]!).map(({ step, reason }) => ({ step, reason }));

function stop(...definitions: ReturnType<typeof flow>[]): string {
  try {
    fakeFlows(definitions).start();
  } catch (e) {
    return (e as Error).message;
  }
  return 'ran';
}

const element = (kind: string, name: string, body = '') => `<${kind}><name>${name}</name>${body}</${kind}>`;
const action = (actionType: string) => element('actionCalls', 'Do', `<actionType>${actionType}</actionType><actionName>x</actionName>`);
const email = (input: string) => element('actionCalls', 'Do', `<actionType>emailSimple</actionType><inputParameters><name>emailAddresses</name><value>${literal('a@b.example')}</value></inputParameters><inputParameters><name>${input}</name><value>${literal('x')}</value></inputParameters>`);
const sends = (...inputs: [string, string][]) => element('actionCalls', 'Do', `<actionType>emailSimple</actionType>${inputs.map(([n, v]) => `<inputParameters><name>${n}</name><value>${literal(v)}</value></inputParameters>`).join('')}`);
const condition = (left: string, operator: string) => element('decisions', 'Do', `<rules><name>r</name><conditions><leftValueReference>${left}</leftValueReference><operator>${operator}</operator><rightValue>${literal('x')}</rightValue></conditions></rules>`);

const UNBUILT: [string, string, string][] = [
  ['an element with no builder', element('transforms', 'Do'), 'element transforms'],
  ['an action type', action('quickAction'), 'action type quickAction'],
  ['an input of Send Email', email('madeUpInput'), 'Send Email with the input madeUpInput'],
  ['an input of Send Custom Notification', element('actionCalls', 'Do', `<actionType>customNotificationAction</actionType><inputParameters><name>targetPageRef</name><value>${literal('x')}</value></inputParameters>`), 'Send Custom Notification with the input targetPageRef'],
  ['a logged email without a body', sends(['logEmailOnSend', 'True'], ['emailSubject', 's'], ['emailAddresses', 'a@b.example']), 'Send Email that logs an email without a subject or a body'],
  ['a logged email without a recipient', sends(['logEmailOnSend', 'True'], ['emailSubject', 's'], ['emailBody', 'b']), 'Send Email that logs an email without a recipient'],
  ['a logged template with a subject of its own', sends(['logEmailOnSend', 'True'], ['emailTemplateId', 'x'], ['emailSubject', 's']), 'Send Email that logs a template with a subject or a body of its own'],
  ['an email without an address', sends(['emailSubject', 's']), 'Send Email without an address'],
  ['a template with useEmailTemplate off', sends(['useEmailTemplate', 'False'], ['emailTemplateId', 'x'], ['emailAddresses', 'a@b.example']), 'Send Email with a template without useEmailTemplate'],
  ['a BCC address alone', sends(['emailSubject', 's'], ['bccRecipientAddressList', 'a@b.example']), 'Send Email to a BCC address alone'],
  ['a logged email with an empty subject', sends(['logEmailOnSend', 'True'], ['emailSubject', ' '], ['emailBody', 'b'], ['emailAddresses', 'a@b.example']), 'Send Email that logs an email without a subject or a body'],
  ['a sender of Send Email', sends(['emailAddresses', 'a@b.example'], ['senderType', 'DefaultWorkflowUser']), 'Send Email with the sender DefaultWorkflowUser'],
  ['an input of an Email Alert', element('actionCalls', 'Do', `<actionType>emailAlert</actionType><actionName>Widget__c.Mail</actionName><inputParameters><name>other</name><value>${literal('x')}</value></inputParameters>`), 'Email Alert with the input other'],
  ['a loop into a variable', element('loops', 'Do', '<assignNextValueToReference>v</assignNextValueToReference>'), 'Loop with assignNextValueToReference of anything but a record variable'],
  ['a loop into a variable the flow also assigns', `<variables><name>w</name><dataType>SObject</dataType><isCollection>false</isCollection><objectType>Widget__c</objectType></variables>${element('loops', 'Do', '<assignNextValueToReference>w</assignNextValueToReference>')}${element('assignments', 'Other', '<assignmentItems><assignToReference>w</assignToReference><operator>Assign</operator></assignmentItems>')}`, 'Loop with assignNextValueToReference to w, which the flow also assigns as a whole'],
  ['an assignment operator', element('assignments', 'Do', '<assignmentItems><assignToReference>v</assignToReference><operator>RemoveAll</operator></assignmentItems>'), 'assignment operator RemoveAll'],
  ['a Subtract from a collection of records', element('assignments', 'Do', `<assignmentItems><assignToReference>rows</assignToReference><operator>Subtract</operator><value>${literal('x')}</value></assignmentItems>`), 'assignment operator Subtract on rows'],
  ['an Add of a text to a collection of records', element('assignments', 'Do', `<assignmentItems><assignToReference>rows</assignToReference><operator>Add</operator><value>${literal('x')}</value></assignmentItems>`), 'assignment operator Add on rows of anything but a record variable, a loop item or what Get Records found'],
  ['a value that names nothing Napex reads', assign('Do', 'v', reference('$User.Title')), 'reference to $User.Title'],
  ['an input mode', assign('Do', 'v', `<inputConfiguratorMode>Formula</inputConfiguratorMode>${literal('x')}`), 'inputConfiguratorMode as a value'],
  ['a kind of value', assign('Do', 'v', '<apexValue>x</apexValue>'), 'apexValue as a value'],
  ['a condition operator', condition('v', 'WasSet'), 'condition WasSet'],
  ['a global variable', condition('$Flow.InterviewGuid', 'EqualTo'), '$Flow.InterviewGuid'],
  ['Delete Records with filters', element('recordDeletes', 'Do', '<object>Widget__c</object><filters/>'), 'Delete Records with filters'],
  ['Delete Records of $Record outside an after-save flow', element('recordDeletes', 'Do', '<inputReference>$Record</inputReference>'), 'Delete Records with inputReference $Record outside an after-save flow'],
  ['Update Records of a parent of $Record without field values', element('recordUpdates', 'Do', '<inputReference>$Record.Box__r</inputReference>'), 'Update Records with no inputAssignments'],
  ['Update Records of a parent of $Record outside an after-save flow', element('recordUpdates', 'Do', '<inputReference>$Record.Box__r</inputReference><inputAssignments><field>Name</field></inputAssignments>'), 'Update Records with inputReference $Record.Box__r outside an after-save flow'],
  ['Update Records of $Record without a triggering record', element('recordUpdates', 'Do', '<inputReference>$Record</inputReference>'), 'Update Records of $Record in a flow without a triggering record'],
  ['Get Records without an output', element('recordLookups', 'Do', '<object>Widget__c</object>'), 'Get Records without an output variable'],
  ['Get Records that hands two fields to one variable', element('recordLookups', 'Do', '<object>Widget__c</object><outputAssignments><assignToReference>v</assignToReference><field>Name</field></outputAssignments><outputAssignments><assignToReference>v</assignToReference><field>Id</field></outputAssignments>'), 'Get Records that hands two fields to v'],
  ['a subflow that stores its outputs and hands them over', element('subflows', 'Do', '<flowName>Child</flowName><storeOutputAutomatically>true</storeOutputAutomatically><outputAssignments><assignToReference>v</assignToReference><name>vOut</name></outputAssignments>'), 'Subflow with storeOutputAutomatically and outputAssignments'],
  ['Update Records of a record a subflow stored', element('recordUpdates', 'Do', '<inputReference>Kid.row</inputReference>') + element('subflows', 'Kid', '<flowName>Child</flowName><storeOutputAutomatically>true</storeOutputAutomatically>'), "Update Records with inputReference Kid.row, an output stored under an element's name"],
  ['Create Records of a record a subflow stored and the flow reads', element('recordCreates', 'Do', '<inputReference>Kid.row</inputReference><connector><targetReference>Read</targetReference></connector>') + assign('Read', 'v', reference('Kid.row.Name')) + element('subflows', 'Kid', '<flowName>Child</flowName><storeOutputAutomatically>true</storeOutputAutomatically>'), "Create Records of Kid.row, an output stored under an element's name that the flow names elsewhere too"],
];

const child = flow('Child', '');

describe('the steps of a flow that are not built', () => {
  it.each(UNBUILT)('lists %s, where a run stops', (_, body, reason) => {
    const parent = flow('F', `${startAt('Do')}${variable('v')}<variables><name>rows</name><dataType>SObject</dataType><isCollection>true</isCollection><objectType>Widget__c</objectType></variables>${body}`);
    expect(listed(parent, child)).toEqual([{ step: 'Do', reason }]);
    expect(stop(parent, child)).toBe(`not implemented: flow F.Do: ${reason}`);
  });

  it('lists entry conditions, where a save stops', () => {
    const def = flow('F', recordStart('Do', 'RecordAfterSave', `<filters><field>Name</field><operator>WasSet</operator><value>${literal('x')}</value></filters>`) + assign('Do', 'v', literal('x')) + variable('v'));
    expect(listed(def)).toEqual([{ step: 'entry conditions', reason: 'condition 1, operator WasSet' }]);
    expect(() => fakeFlows([def]).save([record(widget)])).toThrow('flow F, its entry conditions: condition 1, operator WasSet');
  });

  it.each<[string, Parameters<typeof recordStart>[1], string, string, string]>([
    ['a before-save flow', 'RecordBeforeSave', '$Record', 'EqualTo', 'Update Records with filters and inputReference $Record outside an after-save flow'],
    ['a parent in an after-save flow', 'RecordAfterSave', '$Record.Box__r', 'EqualTo', 'Update Records with filters and inputReference $Record.Box__r outside a before-delete flow'],
    ['an operator that was not asked', 'RecordAfterSave', '$Record', 'Contains', 'Update Records with filter operator Contains on $Record'],
    ['a parent filter that was not asked', 'RecordBeforeDelete', '$Record.Box__r', 'EqualTo', 'Update Records with a filter on $Record.Box__r that is not Equal To a checkbox value'],
  ])('lists Update Records with filters in %s', (_, phase, input, operator, reason) => {
    const def = flow('F', recordStart('Do', phase) + element('recordUpdates', 'Do', `<inputReference>${input}</inputReference><filters><field>Name</field><operator>${operator}</operator><value>${literal('x')}</value></filters><inputAssignments><field>Name</field></inputAssignments>`));
    expect(listed(def)).toEqual([{ step: 'Do', reason }]);
  });

  it.each<[string, string, string]>([
    ['an assignment to $Record', assign('Do', '$Record.Name', literal('x')), 'assignment to $Record.Name'],
    ['Update Records of $Record', element('recordUpdates', 'Do', '<inputReference>$Record</inputReference><inputAssignments><field>Name</field></inputAssignments>'), 'Update Records of $Record'],
    ['Update Records of its parent', element('recordUpdates', 'Do', '<inputReference>$Record.Box__r</inputReference><inputAssignments><field>Name</field></inputAssignments>'), 'Update Records of $Record.Box__r'],
  ])('stops %s in a record-triggered flow that is started by name, without a record', (_, body, what) => {
    const flows = fakeFlows([flow('F', recordStart('Do', body.startsWith('<assignments') ? 'RecordBeforeSave' : 'RecordAfterSave') + body)]);
    expect(() => flows.invoke()).toThrow(`${what} in a flow without a triggering record`);
  });

  it('lists an assignment to $Record in a flow a platform event starts, which cannot write it', () => {
    const def = flow('F', `${startAt('Do', '<object>Widget__c</object><triggerType>PlatformEvent</triggerType>')}${assign('Do', '$Record.Tag__c', literal('x'))}`);
    expect(listed(def)).toEqual([{ step: 'Do', reason: 'assignment to $Record.Tag__c in a flow that runs for a delete or a platform event' }]);
  });

  it('lists an entry formula that reads a global a formula is not given', () => {
    const def = flow('F', recordStart('Do', 'RecordAfterSave', '<filterFormula>{!$Permission.Skip}</filterFormula>') + assign('Do', 'v', literal('x')) + variable('v'));
    expect(listed(def)).toEqual([{ step: 'entry conditions', reason: 'the formula reading $Permission.Skip' }]);
  });

  it('lists an entry formula that reads the running user, which only a formula of the flow is given', () => {
    const def = flow('F', recordStart('Do', 'RecordAfterSave', '<filterFormula>{!$Profile.Name} = {!$User.Id}</filterFormula>') + assign('Do', 'v', literal('x')) + variable('v'));
    expect(listed(def).map((s) => s.reason)).toEqual(['the formula reading $Profile.Name', 'the formula reading $User.Id']);
  });

  it('lists nothing for a logged email with a useEmailTemplate that is off and no template', () => {
    const body = element('actionCalls', 'Do', `<actionType>emailSimple</actionType><inputParameters><name>useEmailTemplate</name><value><booleanValue>false</booleanValue></value></inputParameters>${[['logEmailOnSend', 'True'], ['emailSubject', 's'], ['emailBody', 'b'], ['emailAddresses', 'a@b.example']].map(([n, v]) => `<inputParameters><name>${n}</name><value>${literal(v!)}</value></inputParameters>`).join('')}`);
    expect(listed(flow('F', `${startAt('Do')}${body}`))).toEqual([]);
  });

  it('lists nothing for a flow Napex runs', () => {
    expect(listed(flow('F', `${startAt('Do')}${variable('v')}${assign('Do', 'v', literal('x'))}`))).toEqual([]);
  });

  it('leaves out an element the start does not reach', () => {
    expect(listed(flow('F', `${startAt('Do')}${variable('v')}${assign('Do', 'v', literal('x'))}${element('transforms', 'Alone')}`))).toEqual([]);
    expect(listed(flow('F', `${startAt('Do')}${variable('v')}${assign('Do', 'v', literal('x'), 'Then')}${element('transforms', 'Then')}`))).toEqual([{ step: 'Then', reason: 'element transforms' }]);
  });

  it('counts a subflow with a step that is not built against its caller, at any depth and in a cycle', () => {
    const calls = (name: string, other: string) => flow(name, `${startAt('Call')}${element('subflows', 'Call', `<flowName>${other}</flowName>`)}`);
    const leaf = flow('Leaf', `${startAt('Do')}${element('transforms', 'Do')}`);
    expect(listed(calls('Top', 'Mid'), calls('Mid', 'Leaf'), leaf)).toEqual([{ step: 'Call', reason: 'the subflow Mid, which has a step that is not built' }]);
    expect(listed(calls('A', 'B'), calls('B', 'A'))).toEqual([]);
  });

  it('lists a flow formula that reads what a formula is not given', () => {
    const formula = (expression: string) => flow('F', `${startAt('Do')}${variable('v')}${variable('n', 'Currency')}<formulas><name>f</name><dataType>String</dataType><expression>${expression}</expression></formulas>${assign('Do', 'v', reference('f'))}`);
    expect(listed(formula('{!v}'))).toEqual([]);
    expect(listed(formula('TEXT({!n}) + {!$Profile.Id}'))).toEqual([
      { step: 'Do', reason: 'formula f reading n' },
      { step: 'Do', reason: 'formula f reading $Profile.Id' },
    ]);
  });
});
