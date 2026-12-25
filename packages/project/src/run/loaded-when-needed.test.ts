// A run loads what its source names, and the rest when it is first needed: a trigger at the first save of its object, a class when it is asked for by name.

import { describe, expect, it } from 'vitest';
import { assembleRun, openProject, runScript } from '@napex/project';
import { openLiveOrg } from '@napex/project/live';
import { projectFolder } from '../../test/project-folder.ts';

const AT = 'force-app/main/default';

const flow = (body: string, object = 'Account') =>
  `<Flow xmlns="http://soap.sforce.com/2006/04/metadata"><apiVersion>68.0</apiVersion>${body}<processType>AutoLaunchedFlow</processType><start><connector><targetReference>Step</targetReference></connector><object>${object}</object><recordTriggerType>Create</recordTriggerType><triggerType>RecordAfterSave</triggerType></start><status>Active</status></Flow>`;

const makesContact = flow('<recordCreates><name>Step</name><label>Step</label><inputAssignments><field>LastName</field><value><stringValue>q</stringValue></value></inputAssignments><object>Contact</object></recordCreates>');

const refuses = "trigger ContactT on Contact (before insert) { for (Contact c : Trigger.new) c.addError('refused by ContactT'); }";

const quiet = () => {};

function run(files: Record<string, string>) {
  return assembleRun(openProject(projectFolder(Object.fromEntries(Object.entries(files).map(([path, text]) => [`${AT}/${path}`, text])))));
}

const script = (files: Record<string, string>, source: string) => runScript(run(files), source, 'script.apex', quiet);

const tests = (body: string) => `@IsTest class SaveTest { ${body} }`;

describe('a trigger on an object the source does not name', () => {
  it('runs when a flow saves a record of the object', () => {
    const files = { 'flows/F.flow-meta.xml': makesContact, 'triggers/ContactT.trigger': refuses, 'classes/SaveTest.cls': tests("@IsTest static void t() { insert new Account(Name = 'a'); }") };
    const [method] = run(files).forClass('SaveTest', quiet).runTests('SaveTest').methods;
    expect(method!.message).toMatch(/refused by ContactT/);
    expect(script(files, "insert new Account(Name = 'a');").exception?.message).toMatch(/refused by ContactT/);
  });

  it('runs when only a string names the object', () => {
    const files = { 'triggers/ContactT.trigger': refuses };
    const result = script(files, "SObject c = Schema.getGlobalDescribe().get('Con' + 'tact').newSObject(); c.put('LastName', 'x'); insert c;");
    expect(result.exception?.message).toMatch(/refused by ContactT/);
  });
});

describe('a class the source does not name', () => {
  const classes = {
    'classes/Hidden.cls': 'public class Hidden { public class Inner {} }',
    'classes/Act.cls': "public class Act { @InvocableMethod public static List<String> go(List<String> ids) { System.debug('acted'); return ids; } }",
  };
  const debugged = (source: string) => script(classes, source).debug.map((d) => d.message);

  it('is found by a name the code puts together, after a string that holds a comment opener too', () => {
    expect(debugged("String accept = 'image/*'; System.debug(Type.forName('Hid' + 'den')); /* done */")).toEqual(['Hidden']);
    expect(debugged("System.debug(Type.forName('Hidden.Inner'));")).toEqual(['Hidden.Inner']);
    expect(debugged("System.debug(Type.forName('Nowhere'));")).toEqual(['null']);
  });

  it('is found by Invocable.Action', () => {
    const source = "Invocable.Action a = Invocable.Action.createCustomAction('apex', 'Act'); a.setInvocationParameter('ids', 'x'); System.debug(a.invoke()[0].isSuccess());";
    expect(debugged(source)).toEqual(['acted', 'true']);
  });
});

describe('a unit that does not compile', () => {
  const broken = {
    'triggers/ContactT.trigger': 'trigger ContactT on Contact (before insert) { Integer x = ; }',
    'classes/Wrong.cls': "public class Wrong { public static void n() { Integer x = 'no'; } }",
  };

  it('does not fail a run that never reaches it', () => {
    expect(script(broken, "insert new Account(Name = 'a');")).toMatchObject({ compiled: true, exception: null, notImplemented: null });
  });

  it('is named by file when a save or a name needs it, in every method that does', () => {
    const save = "insert Schema.getGlobalDescribe().get('Con' + 'tact').newSObject();";
    const files = { ...broken, 'classes/SaveTest.cls': tests(`@IsTest static void a() { ${save} } @IsTest static void b() { ${save} } @IsTest static void c() { }`) };
    const methods = run(files).forClass('SaveTest', quiet).runTests('SaveTest').methods;
    expect(methods.map((m) => [m.name, m.outcome, /ContactT\.trigger:1/.test(m.message ?? '')])).toEqual([
      ['a', 'Fail', true],
      ['b', 'Fail', true],
      ['c', 'Pass', false],
    ]);
    expect(script(broken, save)).toMatchObject({ compiled: false, compileProblem: expect.stringMatching(/ContactT\.trigger/) });
    expect(script(broken, "Type.forName('Wro' + 'ng');")).toMatchObject({ compiled: false, compileProblem: expect.stringMatching(/Wrong\.cls:1/) });
  });
});

describe('a test method answers the same whatever ran before it', () => {
  const save = (object: string) => `Schema.getGlobalDescribe().get('${object.slice(0, 3)}' + '${object.slice(3)}').newSObject()`;
  const insert = (object: string, name: string) => `SObject r = ${save(object)}; r.put('${name}', 'x'); insert r;`;
  const methods = (project: ReturnType<typeof run>, only?: string[]) =>
    project
      .forClass('SaveTest', quiet)
      .runTests('SaveTest', only)
      .methods.map((m) => [m.name, m.outcome, m.message ?? m.notImplemented ?? null]);

  it('after a load that failed: its broken unit is still broken, and the units beside it are still loaded', () => {
    const files = {
      'classes/Good.cls': 'public class Good { public static void go() {} }',
      'classes/Wrong.cls': "public class Wrong { public static void n() { Integer x = 'no'; } }",
      'triggers/ContactT.trigger': 'trigger ContactT on Contact (before insert) { Good.go(); Wrong.n(); }',
      'triggers/AccountT.trigger': 'trigger AccountT on Account (before insert) { Good.go(); }',
      'classes/SaveTest.cls': tests(`@IsTest static void a() { ${insert('Contact', 'LastName')} } @IsTest static void b() { System.debug(Type.forName('Wro' + 'ng')); } @IsTest static void c() { ${insert('Account', 'Name')} }`),
    };
    const project = run(files);
    const all = methods(project);
    expect(all.map((m) => [m[1], /Wrong\.cls:1/.test(String(m[2]))])).toEqual([['Fail', true], ['Fail', true], ['Pass', false]]);
    for (const [at, name] of ['a', 'b', 'c'].entries()) expect(methods(project, [name])).toEqual([all[at]]);
  });

  it('after a class that names an object with a broken trigger was loaded with another trigger', () => {
    const files = {
      'classes/Good.cls': 'public class Good { public static void go() { Contact c; } }',
      'triggers/ContactT.trigger': 'trigger ContactT on Contact (before insert) { Integer x = ; }',
      'triggers/AccountT.trigger': 'trigger AccountT on Account (before insert) { Good.go(); }',
      'classes/SaveTest.cls': tests(`@IsTest static void a() { ${insert('Account', 'Name')} } @IsTest static void b() { System.debug(Type.forName('Go' + 'od')); }`),
    };
    const project = run(files);
    expect(methods(project)).toEqual([['a', 'Pass', null], ['b', 'Pass', null]]);
    expect(methods(project, ['b'])).toEqual([['b', 'Pass', null]]);
  });
});

describe('a live org', () => {
  const things = {
    'objects/Thing__c/Thing__c.object-meta.xml': '<CustomObject xmlns="http://soap.sforce.com/2006/04/metadata"><label>Thing</label><pluralLabel>Things</pluralLabel><nameField><label>Name</label><type>Text</type></nameField><deploymentStatus>Deployed</deploymentStatus><sharingModel>ReadWrite</sharingModel></CustomObject>',
    'classes/Act.cls': "public class Act { @InvocableMethod public static void go(List<String> ids) { insert new Contact(LastName = 'acted'); } }",
    'flows/F.flow-meta.xml': flow('<actionCalls><name>Step</name><label>Step</label><actionName>Act</actionName><actionType>apex</actionType><inputParameters><name>ids</name><value><elementReference>$Record.Id</elementReference></value></inputParameters></actionCalls>', 'Thing__c'),
    'triggers/ContactT.trigger': refuses,
  };
  const create = (files: Record<string, string>) => {
    const dir = projectFolder(Object.fromEntries(Object.entries(files).map(([path, text]) => [`${AT}/${path}`, text])));
    const org = openLiveOrg(() => openProject(dir), { seed: () => [] });
    return org.uiCall({ adapter: 'lightning/uiRecordApi.createRecord', args: { recordInput: { apiName: 'Thing__c', fields: { Name: 'a' } } } }).outcome;
  };

  it('runs a flow action and the trigger its insert needs', () => {
    expect(JSON.stringify(create(things))).toMatch(/refused by ContactT/);
  });

  it('names the file of a trigger that does not compile, when the save reaches it', () => {
    const outcome = create({ ...things, 'triggers/ContactT.trigger': 'trigger ContactT on Contact (before insert) { Integer x = ; }' });
    expect(outcome).toMatchObject({ kind: 'problem', file: expect.stringMatching(/ContactT\.trigger/), line: 1 });
  });
});
