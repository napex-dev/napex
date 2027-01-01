import { describe, expect, it } from 'vitest';
import { flagsOf, projectFolder, testRun } from '../../test/project-folder.ts';

const META = 'xmlns="http://soap.sforce.com/2006/04/metadata"';
const MAIN = 'force-app/main/default';

const filter = (value: string) => `<filterLogic>and</filterLogic><filters><field>Name</field><operator>EqualTo</operator><value><stringValue>${value}</stringValue></value></filters>`;
const flow = (name: string, start: string, body = '<screens><name>Step</name></screens>') => ({
  [`${MAIN}/flows/${name}.flow-meta.xml`]: `<Flow ${META}><label>${name}</label><processType>AutoLaunchedFlow</processType><status>Active</status>${body}<start><connector><targetReference>Step</targetReference></connector>${start}</start></Flow>`,
});
const onSave = (criteria = '', type = 'RecordAfterSave') => `${criteria}<object>Account</object><recordTriggerType>Create</recordTriggerType><triggerType>${type}</triggerType>`;

const test = (name: string, body: string, setup = '') => ({
  [`${MAIN}/classes/${name}.cls`]: `@IsTest class ${name} { ${setup && `@TestSetup static void setup() { ${setup} }`} ${body} }`,
});
const SAVES = test('SaveTest', "@IsTest static void other() { insert new Account(Name = 'other'); } @IsTest static void starts() { insert new Account(Name = 'go'); Assert.areEqual(1, [SELECT COUNT() FROM Account]); }");

async function answers(files: Record<string, string>, target: string, ...argv: string[]) {
  const folder = projectFolder(files);
  const { classes, passed, summary } = await testRun(folder, target, { flags: flagsOf(folder, ...argv) });
  return { passed, summary, methods: Object.fromEntries(classes[0]!.methods.map((m) => [m.name, m])) };
}

describe('a flow that Napex cannot run', () => {
  const files = { ...SAVES, ...flow('Stops', onSave(filter('go'))) };

  it('stops the save that starts it, and its Gap names what to leave out', async () => {
    const { methods, passed } = await answers(files, 'SaveTest');
    expect(methods.starts).toMatchObject({ outcome: 'Fail', notImplemented: expect.stringContaining('flow Stops.Step: element screens'), canLeaveOut: 'Flow:Stops' });
    expect(methods.other!.outcome).toBe('Pass');
    expect(passed).toBe(false);
  });

  it('left out, lets the save go on and marks only the test that would have started it', async () => {
    const { methods, passed, summary } = await answers(files, 'SaveTest', '--leave-out', 'Flow:stops');
    expect(methods.starts).toMatchObject({ outcome: 'Pass', leftOut: ['Flow:Stops'] });
    expect(methods.other).not.toHaveProperty('leftOut');
    expect(passed).toBe(true);
    expect(summary.methods).toMatchObject({ pass: 2, leftOut: 1 });
  });

  it('is not left out when another is named', async () => {
    const { methods } = await answers(files, 'SaveTest', '--leave-out', 'Flow:Other');
    expect(methods.starts!.outcome).toBe('Fail');
  });

  it('left out, is marked where its conditions cannot be told', async () => {
    const unknown = filter('go').replace('EqualTo', 'WasSelected');
    const { methods } = await answers({ ...SAVES, ...flow('Stops', onSave(unknown)) }, 'SaveTest', '--leave-out', 'Flow:Stops');
    expect(methods.other).toMatchObject({ outcome: 'Pass', leftOut: ['Flow:Stops'] });
  });

  it('left out before a save, writes nothing to the record', async () => {
    const puts = '<assignments><name>Step</name><assignmentItems><assignToReference>$Record.Site</assignToReference><operator>Assign</operator><value><stringValue>set</stringValue></value></assignmentItems></assignments>';
    const reads = test('ReadTest', "@IsTest static void t() { insert new Account(Name = 'go'); Assert.isNull([SELECT Site FROM Account].Site); }");
    const before = { ...reads, ...flow('Puts', onSave('', 'RecordBeforeSave'), puts) };
    expect((await answers(before, 'ReadTest')).methods.t!.outcome).toBe('Fail');
    expect((await answers(before, 'ReadTest', '--leave-out', 'Flow:Puts')).methods.t).toMatchObject({ outcome: 'Pass', leftOut: ['Flow:Puts'] });
  });

  it('left out in @TestSetup, marks every method of the class', async () => {
    const shared = test('SetupTest', '@IsTest static void a() {} @IsTest static void b() {}', "insert new Account(Name = 'go');");
    const { methods } = await answers({ ...shared, ...flow('Stops', onSave()) }, 'SetupTest', '--leave-out', 'Flow:Stops');
    expect([methods.a!.leftOut, methods.b!.leftOut]).toEqual([['Flow:Stops'], ['Flow:Stops']]);
  });
});

describe('a Gap that a flow leads to', () => {
  const inTrigger = {
    ...flow('Adds', onSave(), '<recordCreates><name>Step</name><object>Contact</object><inputAssignments><field>LastName</field><value><stringValue>x</stringValue></value></inputAssignments></recordCreates>'),
    [`${MAIN}/triggers/OnContact.trigger`]: 'trigger OnContact on Contact (before insert) { Object o = Crypto.nope(); }',
  };
  const direct = "@IsTest static void direct() { insert new Contact(LastName = 'x'); }";
  const throughFlow = "@IsTest static void throughFlow() { insert new Account(Name = 'go'); }";

  it('is offered in the summary only when leaving the flow out gets every test past it', async () => {
    const offers = async (body: string) => (await answers({ ...inTrigger, ...test('BothTest', body) }, 'BothTest')).summary.gaps.map((g) => g.canLeaveOut);
    expect(await offers(throughFlow)).toEqual(['Flow:Adds']);
    expect(await offers(direct + throughFlow)).toEqual([undefined]);
    expect(await offers(throughFlow + direct.replace('direct', 'z'))).toEqual([undefined]);
  });
});

describe('a merge', () => {
  it('stops at a delete flow, which can be left out', async () => {
    const merges = test('MergeTest', "@IsTest static void t() { Account a = new Account(Name = 'a'); Account b = new Account(Name = 'b'); insert a; insert b; merge a b; }");
    const files = { ...merges, ...flow('Gone', '<object>Account</object><recordTriggerType>Delete</recordTriggerType><triggerType>RecordBeforeDelete</triggerType>') };
    expect((await answers(files, 'MergeTest')).methods.t).toMatchObject({ outcome: 'Fail', canLeaveOut: 'Flow:Gone' });
    expect((await answers(files, 'MergeTest', '--leave-out', 'Flow:Gone')).methods.t).toMatchObject({ outcome: 'Pass', leftOut: ['Flow:Gone'] });
  });
});

describe('a flow that a platform event starts', () => {
  const event = {
    [`${MAIN}/objects/Ping__e/Ping__e.object-meta.xml`]: `<CustomObject ${META}><deploymentStatus>Deployed</deploymentStatus><eventType>HighVolume</eventType><label>Ping</label><pluralLabel>Pings</pluralLabel><publishBehavior>PublishAfterCommit</publishBehavior></CustomObject>`,
  };
  const files = { ...event, ...test('EventTest', '@IsTest static void t() { EventBus.publish(new Ping__e()); Test.getEventBus().deliver(); }'), ...flow('Hears', '<object>Ping__e</object><triggerType>PlatformEvent</triggerType>') };

  it('stops the delivery, and left out marks the test', async () => {
    expect((await answers(files, 'EventTest')).methods.t).toMatchObject({ outcome: 'Fail', canLeaveOut: 'Flow:Hears' });
    expect((await answers(files, 'EventTest', '--leave-out', 'Flow:Hears')).methods.t).toMatchObject({ outcome: 'Pass', leftOut: ['Flow:Hears'] });
  });
});

describe('an automation that is not built', () => {
  const rules = (folder: string, tag: string, name: string) => ({
    [`${MAIN}/${folder}/Case.${folder}-meta.xml`]: `<${tag}s ${META}><${tag}><fullName>${name}</fullName><active>true</active><ruleEntry><criteriaItems><field>Case.Subject</field><operation>equals</operation><value>go</value></criteriaItems></ruleEntry></${tag}></${tag}s>`,
  });
  const cases = test('CaseTest', `@IsTest static void other() { insert new Case(Subject = 'other'); }
    @IsTest static void starts() { insert new Case(Subject = 'go'); }
    @IsTest static void byId() { Case c = new Case(Subject = 'go'); Database.DmlOptions o = new Database.DmlOptions(); o.assignmentRuleHeader.assignmentRuleId = [SELECT Id FROM AssignmentRule WHERE Active = true].Id; c.setOptions(o); insert c; }`);

  it('is left out by its type, object and name, and marks the tests that would have started it', async () => {
    const files = { ...cases, ...rules('escalationRules', 'escalationRule', 'Late cases'), ...rules('assignmentRules', 'assignmentRule', 'Route') };
    const stopped = (await answers(files, 'CaseTest', '--leave-out', 'AssignmentRule:Case.Route')).methods;
    expect(stopped.starts).toMatchObject({ outcome: 'Fail', canLeaveOut: 'EscalationRule:Case.Late cases' });
    const { methods, passed } = await answers(files, 'CaseTest', '--leave-out', 'escalationrule:case.late cases', '--leave-out', 'AssignmentRule:Case.Route');
    expect(passed).toBe(true);
    expect(methods.other).not.toHaveProperty('leftOut');
    expect(methods.starts!.leftOut).toEqual(['EscalationRule:Case.Late cases']);
    expect([...methods.byId!.leftOut!].sort()).toEqual(['AssignmentRule:Case.Route', 'EscalationRule:Case.Late cases']);
  });
});
