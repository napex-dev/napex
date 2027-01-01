// A project whose every own name holds the mark `Zq`, and what `napex gaps --shareable` prints of it.
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { napex } from '../../../test/command-run.ts';

function projectFolder(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'napex-shareable-'));
  for (const [path, body] of Object.entries({ 'sfdx-project.json': JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], namespace: 'zqown', sourceApiVersion: '68.0' }), ...files })) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), body);
  }
  return dir;
}

const AT = 'force-app/main/default';
const META = 'xmlns="http://soap.sforce.com/2006/04/metadata"';
const value = (reference: string) => `<value><elementReference>${reference}</elementReference></value>`;
const assign = (name: string, to: string, from: string, next: string, operator = 'Assign') =>
  `<assignments><name>${name}</name><assignmentItems><assignToReference>${to}</assignToReference><operator>${operator}</operator>${value(from)}</assignmentItems><connector><targetReference>${next}</targetReference></connector></assignments>`;

const flow = `<Flow ${META}><processType>AutoLaunchedFlow</processType><status>Active</status>
  <start><object>ZqThing__c</object><recordTriggerType>Create</recordTriggerType><triggerType>RecordAfterSave</triggerType><filterLogic>and</filterLogic><filters><field>ZqField__c</field><operator>ZzOdd</operator><value><stringValue>ZqText</stringValue></value></filters><connector><targetReference>ZqOne</targetReference></connector></start>
  ${assign('ZqOne', 'ZqMissing', 'ZqNowhere.ZqField__c.ZqDeep__c', 'ZqTwo')}
  ${assign('ZqTwo', 'ZqText', '$Permission.ZqPermission', 'ZqThree')}
  ${assign('ZqThree', 'ZqMissing.ZqField__c', 'ZqFormula', 'ZqFour', 'Add')}
  ${assign('ZqFour', 'ZqText', '$Label.zqns.ZqLabel', 'ZqGlobal')}
  ${assign('ZqGlobal', 'ZqText', '$Flow.ZqOne', 'ZqAlone')}
  ${assign('ZqAlone', 'ZqText', '$ZqAlone.ZqField__c', 'ZqFive')}
  <subflows><name>ZqFive</name><flowName>zqns__ZqChild</flowName><connector><targetReference>ZqSix</targetReference></connector></subflows>
  <transforms><name>ZqSix</name></transforms>
  <formulas><name>ZqFormula</name><dataType>String</dataType><expression>{!$Setup.ZqSetting__c.ZqField__c} &amp; {!ZqUnknown}</expression></formulas>
  <variables><name>ZqText</name><dataType>String</dataType><isCollection>false</isCollection><isInput>false</isInput><isOutput>false</isOutput></variables>
</Flow>`;

const marked = () =>
  projectFolder({
    [`${AT}/classes/ZqService.cls`]: `public class ZqService {
      public static void zqRun(HttpRequest zqRequest, ZqThing__c zqRow) {
        zqRequest.setCompressed(1, 2, 3); zqRequest.zqMethod(); Object x = zqRequest.zqProperty;
        ZqAbsent.zqGo(); zqns.ZqPackaged.zqGo(); new ZqAbsent(); new zqns.ZqPackaged();
        x = Schema.ZqAbsent__c; x = System.ZqAbsent; ZqThing__c.zqStatic();
        new Flow.Interview.ZqFlow(new Map<String, Object>()); Flow.Interview.ZqFlow.zqGo();
      }
    }`,
    [`${AT}/triggers/ZqTrigger.trigger`]: 'trigger ZqTrigger on ZqThing__c (before insert) { HttpRequest zqRequest; zqRequest.zqMethod(); new Database.LeadConvert().setRelatedPersonAccountRecord(null); Metadata.Operations.retrieve(null, null); }',
    [`${AT}/escalationRules/Case.escalationRules-meta.xml`]: `<EscalationRules ${META}><escalationRule><fullName>ZqEscalate</fullName><active>true</active></escalationRule></EscalationRules>`,
    [`${AT}/classes/ZqBroken.cls`]: 'public class ZqBroken { zq zq zq',
    [`${AT}/objects/ZqThing__c/ZqThing__c.object-meta.xml`]: `<CustomObject ${META}><label>ZqThing</label><sharingModel>ReadWrite</sharingModel></CustomObject>`,
    [`${AT}/objects/ZqThing__c/fields/ZqField__c.field-meta.xml`]: `<CustomField ${META}><fullName>ZqField__c</fullName><label>ZqField</label><type>Text</type><length>80</length></CustomField>`,
    [`${AT}/assignmentRules/Case.assignmentRules-meta.xml`]: `<AssignmentRules ${META}><assignmentRule><fullName>ZqRoute</fullName><active>true</active></assignmentRule></AssignmentRules>`,
    [`${AT}/flows/ZqFlow.flow-meta.xml`]: flow,
    [`${AT}/flows/ZqNightly.flow-meta.xml`]: `<Flow ${META}><processType>AutoLaunchedFlow</processType><status>Active</status><start><triggerType>Scheduled</triggerType></start></Flow>`,
  });

describe('napex gaps --shareable', () => {
  it('holds no name from the project, as text, as JSON and for one class', async () => {
    const dir = marked();
    const full = await napex(dir, ['gaps', '--all']);
    for (const name of ['ZqRoute', 'ZqFlow', 'ZqBroken', 'ZqMissing', 'ZqPermission', 'zqMethod']) expect(full.stdout).toContain(name);
    for (const more of [[], ['--all'], ['--json'], ['ZqService']]) {
      const { stdout, stderr } = await napex(dir, ['gaps', ...more, '--shareable']);
      expect(stdout + stderr).not.toMatch(/zq/i);
      expect(stdout).toContain('HttpRequest.setCompressed(3 arguments)');
    }
  });

  it('gives the version, the counts and each feature in its general form', async () => {
    const { stdout, status } = await napex(marked(), ['gaps', '--shareable']);
    expect(stdout).toMatch(/^Napex \d+\.\d+\.\d+\n3 classes, 1 that do not parse\n0 of 1 active flows/);
    for (const feature of ['assignment rule … on …', 'flow: element transforms', 'flow: reference to $Permission.…', 'flow: assignment to …', 'HttpRequest.…', 'LeadConvert.setRelatedPersonAccountRecord', 'Operations.retrieve']) expect(stdout).toContain(`  ${feature}`);
    expect(status).toBe(1);
  });

  it('counts no flows for one class, whose flows are not read', async () => {
    const dir = marked();
    expect((await napex(dir, ['gaps', 'ZqService', '--shareable'])).stdout).not.toContain('active flows');
    expect(JSON.parse((await napex(dir, ['gaps', 'ZqService', '--shareable', '--json'])).stdout)).not.toHaveProperty('flows');
  });

  it('is named, with the page for a new issue, by the last line of the full report', async () => {
    const { stdout } = await napex(marked(), ['gaps']);
    expect(stdout.trimEnd().split('\n').at(-1)).toMatch(/napex gaps --shareable.*issues\/new\?template=not-implemented\.yml/);
  });
});
