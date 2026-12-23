import { describe, expect, it } from 'vitest';
import { parseFlowDefinition, parseXml, type FlowDefinition } from '@napex/mirror';
import type { SObjectDescribe } from '@napex/plugin-api';
import { customField as field } from './flow-fixtures.ts';
import { orgRuntime } from './org-runtime.ts';

// Case dml/211 pins what the org does with a flow's Email Alert: it does not show in Limits.getEmailInvocations (a flow's Send Email did not either in the one recording, see the notes of #119).
// These run the actions in an after-save flow on a save and check the gaps for what source lacks.
const param = (name: string, value: string) => `<inputParameters><name>${name}</name><value>${value}</value></inputParameters>`;
const text = (s: string) => `<stringValue>${s}</stringValue>`;
const ref = (s: string) => `<elementReference>${s}</elementReference>`;

const SEND = (inputs: string) => `<actionName>emailSimple</actionName><actionType>emailSimple</actionType>${inputs}`;
const ALERT = (name: string) => `<actionName>${name}</actionName><actionType>emailAlert</actionType>${param('SObjectRowId', ref('$Record.Id'))}`;

function flow(action: string): FlowDefinition {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<Flow xmlns="http://soap.sforce.com/2006/04/metadata">
  <apiVersion>62.0</apiVersion><label>Mail</label><processType>AutoLaunchedFlow</processType><status>Active</status>
  <actionCalls><name>Mail_It</name><label>Mail It</label>${action}<connector><targetReference>Make_Task</targetReference></connector></actionCalls>
  <recordCreates><name>Make_Task</name><label>Make Task</label><object>Gadget__c</object><inputAssignments><field>Name</field><value>${text('after mail')}</value></inputAssignments><storeOutputAutomatically>true</storeOutputAutomatically></recordCreates>
  <start><connector><targetReference>Mail_It</targetReference></connector><object>Widget__c</object><recordTriggerType>Create</recordTriggerType><triggerType>RecordAfterSave</triggerType></start>
</Flow>`;
  return parseFlowDefinition(parseXml(xml, 'Mail.flow-meta.xml'), 'Mail');
}

function runtime(def: FlowDefinition, emailAlerts: SObjectDescribe['emailAlerts'] = []) {
  const widget = {
    name: 'Widget__c',
    keyPrefix: 'a01',
    fields: [{ name: 'Id', type: 'id' }, field('Name', { custom: false })],
    recordFlows: [{ name: def.name, phase: 'after', on: ['insert'] }],
    emailAlerts,
  } as SObjectDescribe;
  const gadget = { name: 'Gadget__c', keyPrefix: 'a02', fields: [{ name: 'Id', type: 'id' }, field('Name', { custom: false })] } as SObjectDescribe;
  return orgRuntime({ objects: [widget, gadget], flows: [def] });
}
const run = (rt: ReturnType<typeof runtime>, apex: string) => rt.runAnonymous(`${apex}\nSystem.debug('gadgets ' + [SELECT COUNT() FROM Gadget__c] + ' invocations ' + Limits.getEmailInvocations());`);
const last = (r: { debug: { message: string }[] }) => r.debug.at(-1)?.message;

describe('Send Email', () => {
  const send = SEND(param('emailAddresses', text('a@example.com')) + param('emailSubject', ref('$Record.Name')) + param('emailBody', text('hello')));

  it('sends and the flow goes on; the Apex email invocations stay 0, as the org records', () => {
    const r = run(runtime(flow(send)), `insert new Widget__c(Name = 'w');`);
    expect(r.notImplemented).toBeNull();
    expect(last(r)).toBe('gadgets 1 invocations 0');
  });

  it('is a gap without an address', () => {
    const r = run(runtime(flow(SEND(param('emailSubject', text('s')) + param('emailBody', text('b'))))), `insert new Widget__c(Name = 'w');`);
    expect(r.notImplemented).toContain('flow Mail.Mail_It: Send Email without an address');
  });
});

describe('Email Alert', () => {
  const alerts = [{ name: 'Mail_Alert', template: 'unfiled$public/Tmpl', templateInSource: true }];

  it('sends the alert of source and the flow goes on', () => {
    const r = run(runtime(flow(ALERT('Widget__c.Mail_Alert')), alerts), `insert new Widget__c(Name = 'w');`);
    expect(r.notImplemented).toBeNull();
    expect(last(r)).toBe('gadgets 1 invocations 0');
  });

  it('is a gap naming the flow and element when the alert is not in source', () => {
    const r = run(runtime(flow(ALERT('Widget__c.Missing')), alerts), `insert new Widget__c(Name = 'w');`);
    expect(r.notImplemented).toContain('flow Mail.Mail_It: email alert Widget__c.Missing is not in the project');
  });

  it('is a gap naming the flow and element when its template is not in source', () => {
    const r = run(runtime(flow(ALERT('Widget__c.Mail_Alert')), [{ name: 'Mail_Alert', template: 'unfiled$public/Gone', templateInSource: false }]), `insert new Widget__c(Name = 'w');`);
    expect(r.notImplemented).toContain('flow Mail.Mail_It: email template unfiled$public/Gone of email alert Widget__c.Mail_Alert is not in the project');
  });
});
