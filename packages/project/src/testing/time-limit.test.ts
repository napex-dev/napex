import { describe, expect, it } from 'vitest';
import { projectFolder, testRun } from '../../test/project-folder.ts';

const CLASSES = 'force-app/main/default/classes';
const cls = (name: string, body: string) => ({ [`${CLASSES}/${name}.cls`]: body });

const runFor = async (seconds: number, files: Record<string, string>, targets: string[], jobs = 1) =>
  (await testRun(projectFolder(files), targets[0]!, { targets, jobs, timeout: seconds })).classes;

const methodOf = async (body: string, seconds = 0.2) => {
  const [result] = await runFor(seconds, cls('LoopTest', `@IsTest class LoopTest {\n${body}\n}`), ['LoopTest']);
  return result!.methods[0]!;
};

const STOPPED = { outcome: 'Fail', timedOut: true, message: expect.stringMatching(/^Napex stopped this test after 0\.2 s/) };

describe('a test that never ends', () => {
  it('is stopped and named with its line, and the tests after it still run', async () => {
    const files = cls('LoopTest', '@IsTest class LoopTest {\n@IsTest static void a() {\nInteger i = 0;\nwhile (true) {}\n}\n@IsTest static void b() {}\n}');
    const [result] = await runFor(0.2, files, ['LoopTest']);
    expect(result).toMatchObject({
      status: 'fail',
      methods: [{ name: 'a', ...STOPPED, stackTrace: 'Class.LoopTest.a: line 4, column 1' }, { name: 'b', outcome: 'Pass' }],
    });
    expect(result!.methods[1]).not.toHaveProperty('timedOut');
  });

  it('is stopped on a worker thread too', async () => {
    const files = { ...cls('LoopTest', '@IsTest class LoopTest { @IsTest static void t() { while (true) {} } }'), ...cls('OtherTest', '@IsTest class OtherTest { @IsTest static void t() {} }') };
    const [loop, other] = await runFor(0.2, files, ['LoopTest', 'OtherTest'], 2);
    expect(loop!.methods).toEqual([expect.objectContaining(STOPPED)]);
    expect(other!.status).toBe('pass');
  });

  it.each([
    ['a loop that catches every exception', '@IsTest static void t() { while (true) { try { Integer.valueOf(\'x\'); } catch (Exception e) {} finally { Integer i = 0; } } }'],
    ['a try around the loop', '@IsTest static void t() { try { while (true) {} } catch (Exception e) {} finally { while (true) {} } }'],
    ['a for loop without a condition', '@IsTest static void t() { for (;;) {} }'],
    ['a do loop', '@IsTest static void t() { do {} while (true); }'],
    ['an iterator without an end', 'class Endless implements Iterator<Integer>, Iterable<Integer> { public Boolean hasNext() { return true; } public Integer next() { return 1; } public Iterator<Integer> iterator() { return this; } }\n@IsTest static void t() { for (Integer i : new Endless()) {} }'],
    ['calls that branch for ever', 'static void f(Integer n) { if (n < 60) { f(n + 1); f(n + 1); } }\n@IsTest static void t() { f(0); }'],
    ['a queued job', 'class Job implements Queueable { public void execute(QueueableContext c) { while (true) {} } }\n@IsTest static void t() { System.enqueueJob(new Job()); }'],
    ['@TestSetup', '@TestSetup static void fill() { while (true) {} }\n@IsTest static void t() {}'],
  ])('is stopped in %s', async (_, body) => {
    expect(await methodOf(body)).toMatchObject(STOPPED);
  });

  it('is stopped soon after its time when each turn is slow', async () => {
    const { ms, timedOut } = await methodOf("@IsTest static void t() { String s = 'ab'.repeat(500000); while (true) { s.reverse(); } }");
    expect(timedOut).toBe(true);
    expect(ms).toBeLessThan(1000);
  });

  it('shows the calls that led to the loop', async () => {
    const { stackTrace } = await methodOf('static void spin() {\nwhile (true) {}\n}\n@IsTest static void t() {\nspin();\n}');
    expect(stackTrace).toBe('Class.LoopTest.spin: line 3, column 1\nClass.LoopTest.t: line 6, column 1');
  });

  it('is stopped in a flow whose steps lead back to themselves', async () => {
    const step = (name: string, next: string) => `<assignments><name>${name}</name><label>${name}</label><assignmentItems><assignToReference>n</assignToReference><operator>Add</operator><value><numberValue>1</numberValue></value></assignmentItems><connector><targetReference>${next}</targetReference></connector></assignments>`;
    const flow = `<Flow xmlns="http://soap.sforce.com/2006/04/metadata"><apiVersion>62.0</apiVersion><label>Spin</label><processType>AutoLaunchedFlow</processType><status>Active</status>${step('One', 'Two')}${step('Two', 'One')}<start><object>Account</object><recordTriggerType>Create</recordTriggerType><triggerType>RecordAfterSave</triggerType><connector><targetReference>One</targetReference></connector></start><variables><name>n</name><dataType>Number</dataType><isCollection>false</isCollection><isInput>false</isInput><isOutput>false</isOutput><scale>0</scale></variables></Flow>`;
    const files = { ...cls('FlowTest', "@IsTest class FlowTest {\n@IsTest static void t() {\ninsert new Account(Name = 'a');\n}\n}"), 'force-app/main/default/flows/Spin.flow-meta.xml': flow };
    const [result] = await runFor(0.5, files, ['FlowTest']);
    expect(result!.methods[0]).toMatchObject({ timedOut: true, stackTrace: 'Class.FlowTest.t: line 3, column 1' });
  });
});

describe('a test within its time', () => {
  it('has the limit to itself', async () => {
    const spin = (name: string) => `@IsTest static void ${name}() { for (Integer i = 0; i < 2000; i++) { String s = 'a'.repeat(1000); } }`;
    const files = cls('ShortTest', `@IsTest class ShortTest { ${['a', 'b', 'c'].map(spin).join(' ')} }`);
    const [result] = await runFor(20, files, ['ShortTest']);
    expect(result!.status).toBe('pass');
  });
});
