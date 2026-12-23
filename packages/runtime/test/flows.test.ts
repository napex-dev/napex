import { describe, expect, it } from 'vitest';
import { parseFlowDefinition, parseXml, type FlowDefinition } from '@napex/mirror';
import type { SObjectDescribe } from '@napex/plugin-api';
import { orgRuntime } from './org-runtime.ts';

// The conformance case triggers/025 pins what the org does with a before-save flow. These cover what a recording cannot:
// the gap for an element not built, a flow run in two runs with different data (docs/explanation/design/language.md), and the after-save Gap.
function flowXml(name: string, triggerType: string, body: string, start = 'Set_Tag'): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<Flow xmlns="http://soap.sforce.com/2006/04/metadata">
  <apiVersion>62.0</apiVersion><label>${name}</label><processType>AutoLaunchedFlow</processType><status>Active</status>
  <variables><name>vCopy</name><dataType>String</dataType><isCollection>false</isCollection><isInput>false</isInput><isOutput>false</isOutput></variables>
  ${body}
  <start><connector><targetReference>${start}</targetReference></connector><object>Widget__c</object><recordTriggerType>CreateAndUpdate</recordTriggerType><triggerType>${triggerType}</triggerType></start>
</Flow>`;
}

const assign = (name: string, to: string, value: string, next?: string) =>
  `<assignments><name>${name}</name><label>${name}</label><assignmentItems><assignToReference>${to}</assignToReference><operator>Assign</operator><value>${value}</value></assignmentItems>${next ? `<connector><targetReference>${next}</targetReference></connector>` : ''}</assignments>`;

const definition = (name: string, xml: string): FlowDefinition => parseFlowDefinition(parseXml(xml, `${name}.flow-meta.xml`), name);

function widget(flows: { name: string; phase: 'before' | 'after' }[]): SObjectDescribe {
  const field = (name: string, extra = {}) => ({ name, type: 'string', createable: true, updateable: true, nillable: true, custom: true, ...extra });
  return {
    name: 'Widget__c',
    keyPrefix: 'a01',
    fields: [{ name: 'Id', type: 'id' }, field('Name', { custom: false }), field('Tag__c')],
    recordFlows: flows.map((f) => ({ ...f, on: ['insert', 'update'] as ('insert' | 'update')[] })),
  } as SObjectDescribe;
}

function runtime(flows: FlowDefinition[], d: SObjectDescribe, trigger?: string) {
  const rt = orgRuntime({ objects: [d], flows });
  if (trigger) rt.loadTrigger(trigger, 'T.trigger');
  return rt;
}
const messages = (r: { debug: { message: string }[] }) => r.debug.map((d) => d.message);

const copyName = definition('Copy_Name', flowXml('Copy_Name', 'RecordBeforeSave', assign('Set_Tag', 'vCopy', '<elementReference>$Record.Name</elementReference>', 'Put_Tag') + assign('Put_Tag', '$Record.Tag__c', '<elementReference>vCopy</elementReference>')));

describe('a before-save flow', () => {
  it('sets a field the before trigger sees, and costs no DML statement', () => {
    const rt = runtime([copyName], widget([{ name: 'Copy_Name', phase: 'before' }]), `trigger W on Widget__c (before insert) { for (Widget__c w : Trigger.new) System.debug('trigger ' + w.Tag__c); }`);
    const r = rt.runAnonymous(`Integer n = Limits.getDmlStatements(); insert new Widget__c(Name = 'one'); System.debug('dml ' + (Limits.getDmlStatements() - n)); System.debug([SELECT Tag__c FROM Widget__c].Tag__c);`);
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual(['trigger one', 'dml 1', 'one']);
  });

  it('gives each run its own values when the same flow runs in two runs with different data', () => {
    const d = widget([{ name: 'Copy_Name', phase: 'before' }]);
    const script = (name: string) => `insert new Widget__c(Name = '${name}'); System.debug([SELECT Tag__c FROM Widget__c].Tag__c);`;
    expect(messages(runtime([copyName], d).runAnonymous(script('first')))).toEqual(['first']);
    expect(messages(runtime([copyName], d).runAnonymous(script('second')))).toEqual(['second']);
  });

  it('stops with a gap naming flow and element when it reaches an element not built, and does not for one it never reaches', () => {
    const body = assign('Set_Tag', '$Record.Tag__c', '<stringValue>x</stringValue>', 'Later') + `<screens><name>Later</name><label>Later</label></screens>`;
    const rt = runtime([definition('Reaches', flowXml('Reaches', 'RecordBeforeSave', body))], widget([{ name: 'Reaches', phase: 'before' }]));
    expect(rt.runAnonymous(`insert new Widget__c();`).notImplemented).toBe('not implemented: flow Reaches.Later: element screens (<anonymous>:1:1)');

    const unreached = assign('Set_Tag', '$Record.Tag__c', '<stringValue>x</stringValue>') + `<screens><name>Never</name><label>Never</label></screens>`;
    const ok = runtime([definition('Skips', flowXml('Skips', 'RecordBeforeSave', unreached))], widget([{ name: 'Skips', phase: 'before' }]));
    const r = ok.runAnonymous(`insert new Widget__c(); System.debug([SELECT Tag__c FROM Widget__c].Tag__c);`);
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual(['x']);
  });

  it('stops with a gap naming flow and element for a Decision IsChanged on anything but a field of $Record', () => {
    const decision = `<decisions><name>Check</name><label>Check</label><rules><name>Moved</name><conditionLogic>and</conditionLogic><conditions><leftValueReference>vCopy</leftValueReference><operator>IsChanged</operator><rightValue><booleanValue>true</booleanValue></rightValue></conditions><label>Moved</label></rules></decisions>`;
    const rt = runtime([definition('Var_Changed', flowXml('Var_Changed', 'RecordBeforeSave', decision, 'Check'))], widget([{ name: 'Var_Changed', phase: 'before' }]));
    expect(rt.runAnonymous(`insert new Widget__c();`).notImplemented).toBe('not implemented: flow Var_Changed.Check: condition IsChanged on vCopy (<anonymous>:1:1)');
  });
});

describe('an after-save flow', () => {
  it('runs after the save, and stops with a gap naming flow and element when it reaches one not built', () => {
    const quiet = definition('Quiet', flowXml('Quiet', 'RecordAfterSave', assign('Set_Tag', 'vCopy', '<elementReference>$Record.Name</elementReference>')));
    const ok = runtime([quiet], widget([{ name: 'Quiet', phase: 'after' }]));
    expect(ok.runAnonymous(`insert new Widget__c(Name = 'n');`).notImplemented).toBeNull();

    const body = assign('Set_Tag', 'vCopy', '<stringValue>x</stringValue>', 'Later') + `<screens><name>Later</name><label>Later</label></screens>`;
    const stops = runtime([definition('After', flowXml('After', 'RecordAfterSave', body))], widget([{ name: 'After', phase: 'after' }]));
    expect(stops.runAnonymous(`insert new Widget__c();`).notImplemented).toBe('not implemented: flow After.Later: element screens (<anonymous>:1:1)');
  });
});

// The conformance case triggers/026 pins trigger order and ties on API name. The org orders flows without a trigger order by
// activation date, which source does not hold, so Napex runs them by API name (docs/explanation/design/saves.md): only a test can pin that.
describe('flows on one object and trigger type', () => {
  /** A before-save flow that copies `Last__c` into its own `Seen_<name>__c`, then sets `Last__c` to its name: a Seen_ field names the flow that ran just before. */
  const chained = (name: string, order?: number) => {
    const body = assign('Set_Seen', `$Record.Seen_${name}__c`, '<elementReference>$Record.Last__c</elementReference>', 'Set_Last') + assign('Set_Last', '$Record.Last__c', `<stringValue>${name}</stringValue>`);
    const xml = flowXml(name, 'RecordBeforeSave', body, 'Set_Seen');
    return definition(name, order === undefined ? xml : xml.replace('</Flow>', `<triggerOrder>${order}</triggerOrder></Flow>`));
  };

  /** The names of the flows in the order they ran, read back along the Seen_ chain from the last one. */
  function ran(flows: FlowDefinition[]): string[] {
    const field = (name: string) => ({ name, type: 'string', createable: true, updateable: true, nillable: true, custom: true });
    const base = widget(flows.map((f) => ({ name: f.name, phase: 'before' as const })));
    const d = { ...base, fields: [...base.fields, ...(['Last__c', ...flows.map((f) => `Seen_${f.name}__c`)].map(field) as unknown as SObjectDescribe['fields'])] } as SObjectDescribe;
    const dump = flows.map((f) => `System.debug('${f.name}=' + w.Seen_${f.name}__c);`).join(' ');
    const r = runtime(flows, d).runAnonymous(`insert new Widget__c(); Widget__c w = [SELECT Last__c, ${flows.map((f) => `Seen_${f.name}__c`).join(', ')} FROM Widget__c]; System.debug('last=' + w.Last__c); ${dump}`);
    expect(r.notImplemented).toBeNull();
    const after = new Map(messages(r).map((m) => m.split('=') as [string, string]));
    const order = [after.get('last')!];
    while (after.get(order[0]!) !== 'null') order.unshift(after.get(order[0]!)!);
    return order;
  }

  it('run by trigger order 1 to 1,000, then without a trigger order by API name, then 1,001 to 2,000, ties by API name', () => {
    const flows = [chained('Gamma'), chained('Late_B', 1500), chained('Beta'), chained('Zed', 1), chained('Late_A', 1500), chained('Alpha'), chained('Early_B', 10), chained('Early_A', 10), chained('High', 1001), chained('Edge', 1000)];
    expect(ran(flows)).toEqual(['Zed', 'Early_A', 'Early_B', 'Edge', 'Alpha', 'Beta', 'Gamma', 'High', 'Late_A', 'Late_B']);
  });

  it('run by API name, case-insensitively, when none has a trigger order, whatever order the object lists them in', () => {
    expect(ran([chained('gamma'), chained('Alpha'), chained('Beta')])).toEqual(['Alpha', 'Beta', 'gamma']);
  });
});

// The conformance cases triggers/040-046 pin which saves a flow runs for. The org cannot record a Napex gap, so these do.
describe('entry conditions Napex cannot evaluate', () => {
  const marking = assign('Set_Tag', '$Record.Tag__c', '<stringValue>x</stringValue>');
  const withStart = (name: string, startExtra: string) => definition(name, flowXml(name, 'RecordBeforeSave', marking).replace('<start>', `<start>${startExtra}`));
  const insertWidget = (flow: FlowDefinition) => runtime([flow], widget([{ name: flow.name, phase: 'before' }])).runAnonymous(`insert new Widget__c(Name = 'w');`);

  it('stop the save with a gap naming the flow, for a comparison not built', () => {
    const flow = withStart('Odd_Operator', '<filterLogic>and</filterLogic><filters><field>Name</field><operator>StartsWith</operator><value><stringValue>w</stringValue></value></filters>');
    expect(insertWidget(flow).notImplemented).toBe('not implemented: flow Odd_Operator, its entry conditions: condition 1, operator StartsWith (<anonymous>:1:1)');
  });

  it('stop the save with a gap naming the flow, for an IsChanged or IsNull whose value is not a boolean', () => {
    const changed = withStart('Changed_Text', '<filters><field>Name</field><operator>IsChanged</operator><value><stringValue>true</stringValue></value></filters>');
    expect(insertWidget(changed).notImplemented).toBe('not implemented: flow Changed_Text, its entry conditions: condition 1, operator IsChanged with a value of stringValue (<anonymous>:1:1)');
    const isNull = withStart('Null_Ref', '<filters><field>Name</field><operator>IsNull</operator><value><elementReference>vCopy</elementReference></value></filters>');
    expect(insertWidget(isNull).notImplemented).toBe('not implemented: flow Null_Ref, its entry conditions: condition 1, operator IsNull with a value of elementReference (<anonymous>:1:1)');
  });

  it('stop the save with a gap naming the flow, for a comparison of values it does not compare', () => {
    const greater = withStart('Greater_Text', '<filters><field>Name</field><operator>GreaterThan</operator><value><numberValue>1</numberValue></value></filters>');
    expect(insertWidget(greater).notImplemented).toBe('not implemented: flow Greater_Text, its entry conditions: condition 1, operator GreaterThan on a String (<anonymous>:1:1)');
    const equal = withStart('Equal_Number', '<filters><field>Name</field><operator>EqualTo</operator><value><numberValue>1</numberValue></value></filters>');
    expect(insertWidget(equal).notImplemented).toBe('not implemented: flow Equal_Number, its entry conditions: condition 1, operator EqualTo on a String and a Double (<anonymous>:1:1)');
    const reference = withStart('Equal_Reference', '<filters><field>Name</field><operator>EqualTo</operator><value><elementReference>vCopy</elementReference></value></filters>');
    expect(insertWidget(reference).notImplemented).toBe('not implemented: flow Equal_Reference, its entry conditions: condition 1, operator EqualTo with a value of elementReference (<anonymous>:1:1)');
  });

  it('stop the save with a gap naming the flow, for a custom logic not built', () => {
    const isNull = '<filters><field>Name</field><operator>IsNull</operator><value><booleanValue>false</booleanValue></value></filters>';
    expect(insertWidget(withStart('Lacking_Logic', `<filterLogic>1 AND 2</filterLogic>${isNull}`)).notImplemented).toBe('not implemented: flow Lacking_Logic, its entry conditions: condition logic 1 AND 2 (<anonymous>:1:1)');
    expect(insertWidget(withStart('Open_Logic', `<filterLogic>(1 AND 1</filterLogic>${isNull}`)).notImplemented).toBe('not implemented: flow Open_Logic, its entry conditions: condition logic (1 AND 1 (<anonymous>:1:1)');
  });

  it('stop the save with a gap naming the flow, for an IsChanged on a field the object lacks', () => {
    const flow = withStart('No_Field', '<filters><field>Gone__c</field><operator>IsChanged</operator><value><booleanValue>true</booleanValue></value></filters>');
    expect(insertWidget(flow).notImplemented).toBe('not implemented: flow No_Field, its entry conditions: condition 1, a field Gone__c the object Widget__c lacks (<anonymous>:1:1)');
  });

  it('stop the save with a gap naming the flow, for a formula that reads a flow variable', () => {
    const flow = withStart('Reads_Variable', '<filterFormula>{!vCopy} = &quot;w&quot;</filterFormula>');
    expect(insertWidget(flow).notImplemented).toBe('not implemented: flow Reads_Variable, its entry conditions: vCopy (<anonymous>:1:1)');
  });

  it('run the flow for the rows a formula admits and not for the others', () => {
    const flow = withStart('By_Formula', '<filterFormula>{!$Record.Name} = &quot;yes&quot;</filterFormula>');
    const rt = runtime([flow], widget([{ name: 'By_Formula', phase: 'before' }]));
    const r = rt.runAnonymous(`insert new List<Widget__c>{ new Widget__c(Name = 'yes'), new Widget__c(Name = 'no') }; for (Widget__c w : [SELECT Name, Tag__c FROM Widget__c ORDER BY Name]) System.debug(w.Name + ' ' + w.Tag__c);`);
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual(['no null', 'yes x']);
  });
});

// Case dml/239 pins the filtered Update Records the org runs. The org cannot record what Napex does not build, so these do.
describe('Update Records with filters', () => {
  const update = (name: string, extra: string, filter = '<filters><field>Name</field><operator>EqualTo</operator><value><stringValue>hit</stringValue></value></filters>') =>
    definition(name, flowXml(name, 'RecordAfterSave', `<recordUpdates><name>Upd</name><label>Upd</label>${extra}<object>Widget__c</object>${filter}<inputAssignments><field>Tag__c</field><value><stringValue>set</stringValue></value></inputAssignments></recordUpdates>`, 'Upd'));
  const run = (flow: FlowDefinition) => runtime([flow], widget([{ name: flow.name, phase: 'after' }])).runAnonymous(`insert new Widget__c(Name = 'w');`);

  it('updates the matches by the input assignments and no other record', () => {
    const flow = update('Upd_Hit', '<filterLogic>and</filterLogic>');
    const rt = runtime([flow], widget([{ name: 'Upd_Hit', phase: 'after' }]));
    const r = rt.runAnonymous(`insert new List<Widget__c>{ new Widget__c(Name = 'hit'), new Widget__c(Name = 'miss') }; for (Widget__c w : [SELECT Name, Tag__c FROM Widget__c ORDER BY Name]) System.debug(w.Name + ' ' + w.Tag__c);`);
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual(['hit set', 'miss null']);
  });

  it('raises a gap naming an operator that is not built', () => {
    const flow = update('Upd_Contains', '<filterLogic>and</filterLogic>', '<filters><field>Name</field><operator>Contains</operator><value><stringValue>w</stringValue></value></filters>');
    expect(run(flow).notImplemented).toBe('not implemented: flow Upd_Contains.Upd: filter operator Contains (<anonymous>:1:1)');
  });

  it('raises a gap naming a custom filter logic', () => {
    expect(run(update('Upd_Logic', '<filterLogic>1 AND (2 OR 3)</filterLogic>')).notImplemented).toBe('not implemented: flow Upd_Logic.Upd: Update Records with filters and filter logic 1 AND (2 OR 3) (<anonymous>:1:1)');
  });

  it('raises a gap for a fault connector', () => {
    expect(run(update('Upd_Fault', '<filterLogic>and</filterLogic><faultConnector><targetReference>Upd</targetReference></faultConnector>')).notImplemented).toBe('not implemented: flow Upd_Fault.Upd: Update Records with filters and faultConnector (<anonymous>:1:1)');
  });
});
