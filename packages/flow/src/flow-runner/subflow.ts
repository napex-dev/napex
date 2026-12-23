// Flow runner: the Subflow element, which starts an interview of another flow of the source with its inputs and hands its outputs back; the subflow runs in the caller's transaction, and the interviews that reach the element together run their subflows in step.

import { childText, childrenNamed, hasChild, type FlowDefinition, type FlowElement } from '@napex/mirror';
import { compiledFlow, type Build } from './compile.ts';
import type { Batch, Element, Frame } from './compiled.ts';
import { flowGap } from './gap.ts';
import { interviewFrame, outputsOf } from './interview.ts';
import { compileValue, compileWrite, type Read, type Write } from './references.ts';
import { advance } from './scheduler.ts';

/** What a subflow interview was started from and where its outputs go: the request a caller makes of the batch. */
interface Call {
  callee: Frame;
}

/** The flow's name is resolved when the element is compiled and recorded in the compiled form (rule 4). A name with no flow in the source, a fault connector and automatic output storage raise their gap when the element runs. */
export function compileSubflow(b: Build, el: FlowElement): Element {
  const flowName = childText(el.node, 'flowName') ?? '';
  const callee: FlowDefinition | undefined = b.resolveFlow(flowName);
  const unbuilt = ['faultConnector', 'storeOutputAutomatically'].find((tag) => hasChild(el.node, tag));
  const inputs: { name: string; read: Read }[] = childrenNamed(el.node, 'inputAssignments').map((a) => ({
    name: (childText(a, 'name') ?? '').toLowerCase(),
    read: compileValue(b, el.name, a.children.find((c) => c.name === 'value')),
  }));
  const outputs: { name: string; write: Write }[] = childrenNamed(el.node, 'outputAssignments').map((a) => ({
    name: (childText(a, 'name') ?? '').toLowerCase(),
    write: compileWrite(b, el.name, childText(a, 'assignToReference') ?? ''),
  }));
  const next = b.link(el.node);
  const batch: Batch<Call> = {
    perform(entries) {
      const first = entries[0]!.frame;
      const failures = advance(entries.map((e) => e.request.callee), compiledFlow(first.runner, callee!));
      // What the caller does when its subflow faults is unrecorded.
      if (failures.length) throw flowGap(first, el.name, 'a fault in the subflow');
      for (const { frame, request } of entries) {
        const out = outputsOf(request.callee);
        for (const { name, write } of outputs) write(frame, out.get(name) ?? null);
      }
    },
  };
  return {
    name: el.name,
    run(fr) {
      if (!callee) throw flowGap(fr, el.name, `subflow ${flowName} is not in the source`);
      if (unbuilt) throw flowGap(fr, el.name, `Subflow with ${unbuilt}`);
      // The org refuses to deploy a flow whose Subflow element points at a screen flow or at a record-triggered flow (dml/231): a project with one is not a project of the org.
      if (callee.processType !== undefined && callee.processType !== 'AutoLaunchedFlow') throw flowGap(fr, el.name, `subflow ${flowName} of the process type ${callee.processType}, which the org does not deploy`);
      if (callee.start.triggerType !== undefined) throw flowGap(fr, el.name, `subflow ${flowName} is a ${callee.start.triggerType} flow, which the org does not deploy`);
      const given = new Map(inputs.map(({ name, read }) => [name, read(fr)]));
      const call: Call = { callee: interviewFrame(fr.runner, fr.ctx, callee, given, fr.services) };
      return { batch, request: call, then: next() };
    },
  };
}
