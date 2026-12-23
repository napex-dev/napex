import { describe, expect, it } from 'vitest';
import { flowDefinitionsUnder, memoryTree } from '@napex/mirror';
import { flowXml, variable } from './flow-fixtures.ts';
import { orgRuntime } from './org-runtime.ts';

/** An autolaunched flow that copies its input to its output: no DML, so nothing but the interview is involved. */
const FLOW = flowXml(`
  <start><connector><targetReference>Copy</targetReference></connector></start>
  <assignments>
    <name>Copy</name>
    <assignmentItems><assignToReference>vOut</assignToReference><operator>Assign</operator><value><elementReference>vIn</elementReference></value></assignmentItems>
  </assignments>
  ${variable('vIn', true, false)}
  ${variable('vOut', false, true)}`);

function run(apex: string) {
  const tree = memoryTree({ 'flows/Copy_Flow.flow-meta.xml': FLOW });
  const runtime = orgRuntime({ flows: flowDefinitionsUnder(tree).values(), org: { mayBeType: () => false } });
  const result = runtime.runAnonymous(apex);
  return { problem: result.compileProblem, exception: result.exception, notImplemented: result.notImplemented, debug: result.debug.map((d) => d.message) };
}

describe('Flow.Interview', () => {
  it('runs an autolaunched flow and returns its outputs through getVariableValue and the typed property', () => {
    const r = run(`
      Flow.Interview.Copy_Flow i = new Flow.Interview.Copy_Flow(new Map<String, Object>{ 'vIn' => 'hello' });
      i.start();
      System.debug(i.getVariableValue('vOut') + ' ' + i.vOut);
      Flow.Interview d = Flow.Interview.createInterview('copy_flow', new Map<String, Object>{ 'vIn' => 'dyn' });
      d.start();
      System.debug(d.getVariableValue('vOut'));`);
    expect(r).toMatchObject({ problem: null, exception: null, notImplemented: null, debug: ['hello hello', 'dyn'] });
  });

  it('fails with the org\'s exceptions for an unstarted interview and an unknown flow name', () => {
    expect(run(`Flow.Interview.createInterview('Copy_Flow', null).getVariableValue('vOut');`).exception).toMatchObject({ type: 'System.FlowException', message: 'Interview not started' });
    expect(run(`Flow.Interview.createInterview('Nope', null);`).exception).toMatchObject({ type: 'System.TypeException', message: 'Invalid type: Nope' });
  });

  it('reports a Flow.Interview.<Name> of no flow as an invalid type', () => {
    expect(run(`Flow.Interview.Nope i = new Flow.Interview.Nope(null);`).problem).toBe('Invalid type: Flow.Interview.Nope');
  });
});
