import { describe, expect, it } from 'vitest';
import { parseFlowDefinition, parseXml, type FlowDefinition } from '@napex/mirror';
import type { SObjectDescribe } from '@napex/plugin-api';
import { stubPlugin } from '@napex/managed';
import { stdlib } from '@napex/stdlib';
import { customField as field } from './flow-fixtures.ts';
import { orgRuntime } from './org-runtime.ts';

// The conformance cases core/038-040 pin what the org does with an Apex action (run through Flow.Interview, as a before-save
// flow cannot hold an action there). These run the same action in a before-save flow on a save, which Napex does not check.
const PRIM = `public class Act_Prim {
  public static Integer calls = 0;
  @InvocableMethod public static List<String> shout(List<String> names) { calls++; List<String> o = new List<String>(); for (String n : names) o.add(n.toUpperCase() + '!'); return o; }
}`;
const TYPED = `public class Act_Typed {
  public class Req { @InvocableVariable(required=true) public String name; @InvocableVariable public Integer times; }
  public class Res { @InvocableVariable public String text; @InvocableVariable public Integer total; }
  @InvocableMethod public static List<Res> repeat(List<Req> reqs) {
    List<Res> o = new List<Res>();
    for (Req r : reqs) { Res s = new Res(); s.text = r.name.repeat(r.times == null ? 1 : r.times); s.total = r.times; o.add(s); }
    return o;
  }
}`;
const FAIL = `public class Act_Fail {
  @InvocableMethod public static void boom(List<String> names) { throw new IllegalArgumentException('boom ' + names[0]); }
}`;

const param = (name: string, ref: string) => `<inputParameters><name>${name}</name><value><elementReference>${ref}</elementReference></value></inputParameters>`;
const out = (name: string, to: string) => `<outputParameters><assignToReference>${to}</assignToReference><name>${name}</name></outputParameters>`;

function flow(name: string, action: string, actionName: string, inputs: string, outputs: string): FlowDefinition {
  const variable = (n: string, type: string) => `<variables><name>${n}</name><dataType>${type}</dataType><isCollection>false</isCollection><isInput>false</isInput><isOutput>false</isOutput></variables>`;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<Flow xmlns="http://soap.sforce.com/2006/04/metadata">
  <apiVersion>62.0</apiVersion><label>${name}</label><processType>AutoLaunchedFlow</processType><status>Active</status>
  ${variable('vText', 'String')}${variable('vTotal', 'Number')}
  <actionCalls><name>${action}</name><label>${action}</label><actionName>${actionName}</actionName><actionType>apex</actionType>${inputs}${outputs}<connector><targetReference>Put</targetReference></connector></actionCalls>
  <assignments><name>Put</name><label>Put</label><assignmentItems><assignToReference>$Record.Tag__c</assignToReference><operator>Assign</operator><value><elementReference>vText</elementReference></value></assignmentItems></assignments>
  <start><connector><targetReference>${action}</targetReference></connector><object>Widget__c</object><recordTriggerType>CreateAndUpdate</recordTriggerType><triggerType>RecordBeforeSave</triggerType></start>
</Flow>`;
  return parseFlowDefinition(parseXml(xml, `${name}.flow-meta.xml`), name);
}

function runtime(def: FlowDefinition, classes: string[]) {
  const widget = {
    name: 'Widget__c',
    keyPrefix: 'a01',
    fields: [{ name: 'Id', type: 'id' }, field('Name', { custom: false }), field('Tag__c')],
    recordFlows: [{ name: def.name, phase: 'before', on: ['insert', 'update'] }],
  } as SObjectDescribe;
  const rt = orgRuntime({ objects: [widget], flows: [def] });
  for (const c of classes) rt.loadClass(c);
  return rt;
}
const messages = (r: { debug: { message: string }[] }) => r.debug.map((d) => d.message);

describe('an Apex action', () => {
  it('passes a primitive in and out, one call of the method for all interviews of a save', () => {
    const rt = runtime(flow('Prim', 'Call', 'Act_Prim', param('names', '$Record.Name'), out('output', 'vText')), [PRIM]);
    const r = rt.runAnonymous(`insert new List<Widget__c>{ new Widget__c(Name = 'a'), new Widget__c(Name = 'b') }; for (Widget__c w : [SELECT Tag__c FROM Widget__c ORDER BY Name]) System.debug(w.Tag__c); System.debug('calls ' + Act_Prim.calls);`);
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual(['A!', 'B!', 'calls 1']);
  });

  it('maps @InvocableVariable inputs by name and its outputs back, a Number variable holding a Decimal', () => {
    const rt = runtime(flow('Typed', 'Call', 'Act_Typed', param('name', '$Record.Name') + '<inputParameters><name>times</name><value><numberValue>3.0</numberValue></value></inputParameters>', out('text', 'vText') + out('total', 'vTotal')), [TYPED]);
    const r = rt.runAnonymous(`insert new Widget__c(Name = 'ab'); System.debug([SELECT Tag__c FROM Widget__c].Tag__c);`);
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual(['ababab']);
  });

  it('fails the save of the row with the DmlException the org gives when the method throws, and stores nothing (case dml/180)', () => {
    const rt = runtime(flow('Fail', 'Call', 'Act_Fail', param('names', '$Record.Name'), ''), [FAIL]);
    const r = rt.runAnonymous(`try { insert new Widget__c(Name = 'x'); } catch (Exception e) { System.debug(e.getTypeName() + '|' + e.getMessage()); } System.debug([SELECT COUNT() FROM Widget__c]);`);
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual([
      "System.DmlException|Insert failed. First exception on row 0; first error: APEX_FAILED, We can't save this record because the “Fail” process failed. Give your Salesforce admin these details. CANNOT_EXECUTE_FLOW_TRIGGER: An Apex error occurred: System.IllegalArgumentException: boom x\n Error ID: 1-1 (1): []",
      '0',
    ]);
  });

  it('fails the flow when a required @InvocableVariable input is null', () => {
    const rt = runtime(flow('Typed', 'Call', 'Act_Typed', param('times', 'vTotal'), out('text', 'vText')), [TYPED]);
    const r = rt.runAnonymous(`try { insert new Widget__c(Name = 'x'); System.debug('saved'); } catch (Exception e) { System.debug(e.getTypeName()); }`);
    expect(messages(r)).toEqual(['System.FlowException']);
  });

  // A managed package's class with only signatures runs as a stub (docs/explanation/design/project.md, #259); a fake with an @InvocableMethod replaces it.
  it('runs a package class that has only signatures as a stub: the inputs are accepted, no outputs, the interview goes on', () => {
    const def = flow('Stub', 'Call', 'Acme__Hook', param('names', '$Record.Name'), out('output', 'vText'));
    const rt = orgRuntime({
      plugins: [...stdlib, stubPlugin({ namespace: 'Acme', classes: [{ name: 'Hook', constructors: [], methods: [], properties: [], inner: [] }] })],
      objects: [{ name: 'Widget__c', keyPrefix: 'a01', fields: [{ name: 'Id', type: 'id' }, { name: 'Name', type: 'string', createable: true, updateable: true, nillable: true }, { name: 'Tag__c', type: 'string', createable: true, updateable: true, nillable: true, custom: true }], recordFlows: [{ name: 'Stub', phase: 'before', on: ['insert', 'update'] }] } as SObjectDescribe],
      flows: [def],
    });
    const r = rt.runAnonymous(`insert new Widget__c(Name = 'x'); System.debug([SELECT Tag__c FROM Widget__c].Tag__c);`);
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual(['null']);
  });

  it('stops with a gap for a class without an @InvocableMethod, when reached', () => {
    const rt = runtime(flow('Nope', 'Call', 'Missing_Class', '', ''), []);
    expect(rt.runAnonymous(`insert new Widget__c(Name = 'x');`).notImplemented).toBe(`not implemented: flow Nope.Call: Apex class Missing_Class has no @InvocableMethod in the project's source (<anonymous>:1:1)`);
  });
});
