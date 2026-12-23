// Flow runner: the Apex action element, which calls the @InvocableMethod of a user class with the inputs of an interview and maps its outputs back to flow variables.

import { childText, childrenNamed, hasChild, type FlowElement } from '@napex/mirror';
import type { Value } from '@napex/plugin-api';
import type { Build } from './compile.ts';
import { storeAutomaticOutputs, storesAutomatically } from './automatic-output.ts';
import type { Batch, Element } from './compiled.ts';
import { compileEmailAlert, compileSendEmail } from './email-action.ts';
import { apexFault, faultPath, isFault, unhandledFault } from './fault.ts';
import { flowGap, gapElement } from './gap.ts';
import { compileValue, compileWrite } from './references.ts';

/** The inputs an interview gives the method, by the name the flow gives each. */
type Request = Map<string, Value>;

/**
 * An Apex action of `actionType` apex. The interviews of one save that reach it together call the method once with all their
 * inputs (#118). An exception of the method is a fault of every interview of the call: each goes down the fault connector or fails.
 */
export function compileApexAction(b: Build, el: FlowElement): Element {
  const actionType = childText(el.node, 'actionType') ?? '';
  if (actionType === 'emailSimple') return compileSendEmail(b, el);
  if (actionType === 'emailAlert') return compileEmailAlert(b, el);
  if (actionType !== 'apex') return gapElement(el.name, `action type ${actionType}`);
  const className = childText(el.node, 'actionName') ?? '';
  const inputs = childrenNamed(el.node, 'inputParameters').map((p) => ({ name: childText(p, 'name') ?? '', read: compileValue(b, el.name, p.children.find((c) => c.name === 'value')) }));
  const outputs = childrenNamed(el.node, 'outputParameters').map((p) => ({ name: childText(p, 'name') ?? '', write: compileWrite(b, el.name, childText(p, 'assignToReference') ?? '') }));
  const automatic = storesAutomatically(el);
  const onFault = hasChild(el.node, 'faultConnector') ? b.link(el.node, 'faultConnector') : undefined;
  const next = b.link(el.node);

  const batch: Batch<Request> = {
    perform(entries) {
      const first = entries[0]!.frame;
      const action = first.ctx.invocable(className);
      if (!action) throw flowGap(first, el.name, `Apex class ${className} has no @InvocableMethod in the project's source`);
      for (const { request } of entries) for (const p of action.inputs) if (p.required && (request.get(p.name) ?? null) === null) throw unhandledFault();
      let results: readonly ReadonlyMap<string, Value>[];
      try {
        results = action.call(entries.map((e) => e.request));
      } catch (e) {
        if (!isFault(e)) throw e;
        // The method's exception fails every interview of the call (case dml/180-182); each goes down the fault connector or fails.
        const fault = apexFault(e);
        for (const entry of entries) entry.fault = fault;
        return;
      }
      entries.forEach(({ frame }, i) => {
        for (const o of outputs) o.write(frame, results[i]!.get(o.name) ?? null);
        if (automatic) storeAutomaticOutputs(b, el.name, frame, results[i]!);
      });
    },
  };

  return {
    name: el.name,
    run(fr) {
      const request: Request = new Map(inputs.map((i) => [i.name, i.read(fr)]));
      return { batch, request, then: next(), ...faultPath(onFault) };
    },
  };
}
