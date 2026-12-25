import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openProject } from '@napex/project';

function sfdx(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'napex-flows-'));
  put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
  for (const [path, body] of Object.entries(files)) put(dir, path, body);
  return dir;
}

function put(dir: string, path: string, body: string) {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), body);
}

const FLOWS = 'force-app/main/default/flows';
const NS = 'xmlns="http://soap.sforce.com/2006/04/metadata"';

const recordFlow = (status: string, start = '') => `<?xml version="1.0" encoding="UTF-8"?>
<Flow ${NS}>
  <apiVersion>62.0</apiVersion>
  <label>Stamp</label>
  <processType>AutoLaunchedFlow</processType>
  <status>${status}</status>
  <variables><name>count</name><dataType>Number</dataType><isCollection>false</isCollection><isInput>true</isInput><isOutput>false</isOutput><scale>0</scale></variables>
  <formulas><name>Doubled</name><dataType>Number</dataType><expression>{!count} * 2</expression><scale>0</scale></formulas>
  <textTemplates><name>Greeting</name><isViewedAsPlainText>true</isViewedAsPlainText><text>Hello {!count}</text></textTemplates>
  <assignments><name>Set_Name</name><label>Set Name</label><assignmentItems><assignToReference>$Record.Name</assignToReference><operator>Assign</operator><value><stringValue>x</stringValue></value></assignmentItems></assignments>
  <start>
    <locationX>0</locationX><locationY>0</locationY>
    <connector><targetReference>Set_Name</targetReference></connector>
    <filterLogic>and</filterLogic>
    <filters><field>Name</field><operator>EqualTo</operator><value><stringValue>a</stringValue></value></filters>
    <object>Account</object>
    <recordTriggerType>CreateAndUpdate</recordTriggerType>
    <triggerType>RecordBeforeSave</triggerType>
    ${start}
  </start>
</Flow>`;

describe('project flows', () => {
  const dir = sfdx({
    [`${FLOWS}/Stamp.flow-meta.xml`]: recordFlow('Active', '<flowTriggerOrder>10</flowTriggerOrder>'),
    [`${FLOWS}/Old_Draft.flow-meta.xml`]: recordFlow('Draft'),
    [`${FLOWS}/Old_Obsolete.flow-meta.xml`]: recordFlow('Obsolete'),
  });
  const project = openProject(dir);

  it('resolves an active flow by API name to its parsed definition', () => {
    const flow = project.flows.get('stamp')!;
    expect(flow.name).toBe('Stamp');
    expect(flow.status).toBe('Active');
    expect(flow.processType).toBe('AutoLaunchedFlow');
    expect(flow.start).toMatchObject({ object: 'Account', triggerType: 'RecordBeforeSave', recordTriggerType: 'CreateAndUpdate', triggerOrder: 10, filterLogic: 'and', connector: 'Set_Name' });
    expect(flow.start.filters).toHaveLength(1);
    expect(flow.variables.get('count')).toMatchObject({ dataType: 'Number', isCollection: false, isInput: true, isOutput: false });
    expect(flow.formulas.get('Doubled')).toMatchObject({ expression: '{!count} * 2' });
    expect(flow.textTemplates.get('Greeting')).toMatchObject({ text: 'Hello {!count}' });
    expect(flow.elements.get('Set_Name')).toMatchObject({ kind: 'assignments', name: 'Set_Name' });
  });

  it('resolves a Draft or an Obsolete file, with its status (Flow.Interview of it starts, case core/044)', () => {
    expect(project.flows.get('old_draft')?.status).toBe('Draft');
    expect(project.flows.get('old_obsolete')?.status).toBe('Obsolete');
    expect([...project.flows.keys()].sort()).toEqual(['old_draft', 'old_obsolete', 'stamp']);
  });

  it('is read-only, and the same object for every lookup', () => {
    const flow = project.flows.get('stamp')!;
    expect(Object.isFrozen(flow)).toBe(true);
    const write = () => {
      (flow as { status: string }).status = 'Draft';
    };
    expect(write).toThrow();
    expect(project.flows.get('stamp')).toBe(flow);
    expect(openProject(dir).flows.get('stamp')).toBe(flow);
  });

  it('lists the record-triggered flows of an object from the definitions', () => {
    expect(project.schema.sobject?.('Account')?.recordFlows).toEqual([{ name: 'Stamp', phase: 'before', on: ['insert', 'update'] }]);
  });
});
