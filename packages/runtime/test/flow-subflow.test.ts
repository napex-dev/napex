import { describe, expect, it } from 'vitest';
import { flowDefinitionsUnder, memoryTree } from '@napex/mirror';
import { flowXml, variable } from './flow-fixtures.ts';
import { orgRuntime } from './org-runtime.ts';

const flow = flowXml;

/** Copies its input to its output. */
const CHILD = flow(`
  <start><connector><targetReference>Copy</targetReference></connector></start>
  <assignments>
    <name>Copy</name>
    <assignmentItems><assignToReference>vOut</assignToReference><operator>Assign</operator><value><elementReference>vIn</elementReference></value></assignmentItems>
  </assignments>
  ${variable('vIn', true, false)}
  ${variable('vOut', false, true)}`);

/** Calls the flow named `called` with its input and returns what that flow returns. */
const caller = (called: string) =>
  flow(`
  <start><connector><targetReference>Call</targetReference></connector></start>
  <subflows>
    <name>Call</name>
    <flowName>${called}</flowName>
    <inputAssignments><name>vIn</name><value><elementReference>vNote</elementReference></value></inputAssignments>
    <outputAssignments><assignToReference>vBack</assignToReference><name>vOut</name></outputAssignments>
  </subflows>
  ${variable('vNote', true, false)}
  ${variable('vBack', false, true)}`);

function run(flows: Record<string, string>, apex: string) {
  const tree = memoryTree(Object.fromEntries(Object.entries(flows).map(([name, xml]) => [`flows/${name}.flow-meta.xml`, xml])));
  const runtime = orgRuntime({ flows: flowDefinitionsUnder(tree).values(), org: { mayBeType: () => false } });
  const result = runtime.runAnonymous(apex);
  return { problem: result.compileProblem, exception: result.exception, notImplemented: result.notImplemented, debug: result.debug.map((d) => d.message) };
}

const START = `
  Flow.Interview i = Flow.Interview.createInterview('Outer', new Map<String, Object>{ 'vNote' => 'hi' });
  i.start();
  System.debug(i.getVariableValue('vBack'));`;

describe('the Subflow element', () => {
  it('passes its inputs to the called flow and stores the outputs it returns', () => {
    expect(run({ Outer: caller('Inner'), Inner: CHILD }, START)).toMatchObject({ exception: null, notImplemented: null, debug: ['hi'] });
  });

  it('is a gap naming the flow and the element when the called flow is not in the source', () => {
    const r = run({ Outer: caller('Gone') }, START);
    expect(r.notImplemented).toContain('not implemented: flow Outer.Call: subflow Gone is not in the source');
  });

  // The org refuses to deploy these (case dml/231 notes the deploy errors), so no recording can hold them.
  it('is a gap when the called flow is a screen flow', () => {
    const screen = CHILD.replace('<processType>AutoLaunchedFlow</processType>', '<processType>Flow</processType>');
    expect(run({ Outer: caller('Inner'), Inner: screen }, START).notImplemented).toContain('subflow Inner of the process type Flow, which the org does not deploy');
  });

  it('is a gap when the called flow is record-triggered', () => {
    const triggered = CHILD.replace('<start>', '<start><object>Account</object><triggerType>RecordAfterSave</triggerType>');
    expect(run({ Outer: caller('Inner'), Inner: triggered }, START).notImplemented).toContain('subflow Inner is a RecordAfterSave flow, which the org does not deploy');
  });
});
