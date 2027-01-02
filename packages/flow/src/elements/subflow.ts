// Flow runner: the Subflow element, which starts an interview of another flow of the source with its inputs and hands its outputs back; the subflow runs in the caller's transaction, and the interviews that reach the element together run their subflows in step.

import { feature, safeToShow, type Feature } from '@napex/apex-model';
import { childText, childrenNamed, hasChild, type FlowDefinition, type FlowElement } from '@napex/schema';
import type { Batch, Build, Element, Frame, Read, Write } from '../running/compiled.ts';
import { flowGap, gapElement } from '../running/gap.ts';
import { interviewFrame, outputsToCaller } from '../running/frame.ts';
import { storeSubflowOutputs } from '../resources/automatic-output.ts';
import { givenToSubflow, originOf } from '../resources/converted-text.ts';
import { compileValue, compileWrite } from '../resources/references.ts';
import { kindOfElement, variableNamed } from '../resources/flow-reference.ts';
import { isText } from '../resources/variable-types.ts';
import { advance } from '../running/scheduler.ts';

interface Call {
  callee: Frame;
}

function refusalOf(flowName: string, callee: FlowDefinition | undefined, unbuilt: string | undefined): Feature | undefined {
  if (!callee) return feature`subflow ${flowName} is not in the source`;
  if (unbuilt) return feature`Subflow with ${safeToShow(unbuilt)}`;
  if (callee.processType !== undefined && callee.processType !== 'AutoLaunchedFlow') return feature`subflow ${flowName} of the process type ${safeToShow(callee.processType)}, which the org does not deploy`;
  return callee.start.triggerType === undefined ? undefined : feature`subflow ${flowName} is a ${safeToShow(callee.start.triggerType)} flow, which the org does not deploy`;
}

export function compileSubflow(b: Build, el: FlowElement): Element {
  const flowName = childText(el.node, 'flowName') ?? '';
  const callee = b.resolveFlow(flowName);
  const automatic = kindOfElement(el) === 'stored outputs';
  const unbuilt = hasChild(el.node, 'faultConnector') ? 'faultConnector' : automatic && hasChild(el.node, 'outputAssignments') ? 'storeOutputAutomatically and outputAssignments' : undefined;
  const inputs: { name: string; read: Read }[] = childrenNamed(el.node, 'inputAssignments').map((a) => {
    const name = (childText(a, 'name') ?? '').toLowerCase();
    const value = a.children.find((c) => c.name === 'value');
    const [read, origin] = [compileValue(b, el.name, value), originOf(b, value)];
    const variable = callee && variableNamed(callee.def, name);
    return { name, read: variable && isText(variable) ? (fr) => givenToSubflow({ frame: fr, element: el.name, origin }, variable, read(fr)) : read };
  });
  const outputs: { name: string; write: Write }[] = childrenNamed(el.node, 'outputAssignments').map((a) => ({
    name: (childText(a, 'name') ?? '').toLowerCase(),
    write: compileWrite(b, el.name, childText(a, 'assignToReference') ?? ''),
  }));
  const next = b.link(el.node);
  const batch: Batch<Call> = {
    perform(entries) {
      const first = entries[0]!.frame;
      const failures = advance(entries.map((e) => e.request.callee), callee!.compiled());
      if (failures.length) throw flowGap(first, el.name, 'a fault in the subflow');
      for (const { frame, request } of entries) {
        const out = outputsToCaller(request.callee);
        for (const { name, write } of outputs) write(frame, out.get(name) ?? null);
        if (automatic) storeSubflowOutputs(b, el.name, frame, out);
      }
    },
  };
  const reason = refusalOf(flowName, callee?.def, unbuilt);
  if (!callee || reason) return gapElement(b, el.name, reason!);
  return {
    name: el.name,
    run(fr) {
      const given = new Map(inputs.map(({ name, read }) => [name, read(fr)]));
      const call: Call = { callee: interviewFrame(fr.host, callee.compiled(), given, fr) };
      return { batch, request: call, then: next() };
    },
  };
}
