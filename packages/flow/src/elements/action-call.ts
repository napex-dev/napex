// Flow runner: the Apex action element, which calls the @InvocableMethod of a user class with the inputs of an interview and maps its outputs back to flow variables. In a flow a platform event triggers, an action in a new transaction never runs in a test, nor does what follows it (case events/Tst_EventFlow). An action that throws loses what it saved, also when a fault path handles it (case events/Tst_PublishThenCallout).

import { childText, childrenNamed, hasChild, type FlowElement } from '@napex/schema';
import { feature, safeToShow, type Value } from '@napex/apex-model';
import type { Batch, Build, Element, Frame } from '../running/compiled.ts';
import { noteGivenItems } from '../resources/collections.ts';
import { calledSlot, storeActionOutputs } from '../resources/automatic-output.ts';
import { compileCustomNotification } from './custom-notification.ts';
import { compileEmailAlert, compileSendEmail } from './email-action.ts';
import { apexFault, faultPath, isFault, unhandledFault } from '../running/fault.ts';
import { flowGap, gapElement } from '../running/gap.ts';
import { hasRecordedScale } from '../resources/number-scale.ts';
import { withoutText } from '../resources/number-text.ts';
import { compileActionInput, isEmptyConstant } from '../resources/constants.ts';
import { kindOfElement } from '../resources/flow-reference.ts';
import { compileWrite } from '../resources/references.ts';

type Request = Map<string, Value>;

export function compileActionCall(b: Build, el: FlowElement): Element {
  const action = compileAction(b, el);
  const model = childText(el.node, 'flowTransactionModel') ?? 'CurrentTransaction';
  if (model === 'CurrentTransaction') return action;
  const onEvent = b.def.start.triggerType === 'PlatformEvent';
  const neverRuns = model === 'NewTransaction' && childText(el.node, 'actionType') === 'apex';
  const reason = feature`an action of the transaction model ${safeToShow(model)} in a flow a platform event triggers`;
  const stop = onEvent && !neverRuns ? b.gap(el.name, reason) : (fr: Frame): never => {
    throw flowGap(fr, el.name, reason.text);
  };
  return {
    name: el.name,
    run(fr) {
      if (!fr.onEvent) return action.run(fr);
      if (neverRuns && onEvent) return null;
      return stop(fr);
    },
  };
}

function compileAction(b: Build, el: FlowElement): Element {
  if (b.def.start.triggerType === 'RecordBeforeSave') return gapElement(b, el.name, feature`an action in a before-save flow`);
  const actionType = childText(el.node, 'actionType') ?? '';
  if (actionType === 'emailSimple') return compileSendEmail(b, el);
  if (actionType === 'emailAlert') return compileEmailAlert(b, el);
  if (actionType === 'customNotificationAction') return compileCustomNotification(b, el);
  if (actionType !== 'apex') return gapElement(b, el.name, feature`action type ${safeToShow(actionType)}`);
  const className = childText(el.node, 'actionName') ?? '';
  const inputs = childrenNamed(el.node, 'inputParameters').map((p) => {
    const value = p.children.find((c) => c.name === 'value');
    return { name: childText(p, 'name') ?? '', read: compileActionInput(b, el.name, value), empty: isEmptyConstant(b, value) };
  });
  const emptied = new Set(inputs.filter((i) => i.empty).map((i) => i.name));
  const outputs = childrenNamed(el.node, 'outputParameters').map((p) => ({ name: childText(p, 'name') ?? '', write: compileWrite(b, el.name, childText(p, 'assignToReference') ?? '') }));
  const automatic = kindOfElement(el) === 'stored outputs';
  if (automatic) b.slotOf(calledSlot(el.name));
  const onFault = hasChild(el.node, 'faultConnector') ? b.link(el.node, 'faultConnector') : undefined;
  const next = b.link(el.node);

  const batch: Batch<Request> = {
    perform(entries) {
      const first = entries[0]!.frame;
      const action = first.host.invocable(className);
      if (!action) throw flowGap(first, el.name, `Apex class ${className} has no @InvocableMethod in the project's source`, 'project-data');
      for (const { request } of entries) {
        for (const p of action.inputs) {
          if (!p.required) continue;
          if ((request.get(p.name) ?? null) === null) throw unhandledFault();
          if (emptied.has(p.name)) throw flowGap(first, el.name, `an empty constant given to the required input ${p.name}`);
        }
      }
      let results: readonly ReadonlyMap<string, Value>[];
      try {
        results = first.host.undoneIfItFails(() => action.call(entries.map((e) => e.request)));
      } catch (e) {
        if (!isFault(e)) throw e;
        const fault = apexFault(e, first.host.runningTest());
        for (const entry of entries) entry.fault = fault;
        return;
      }
      entries.forEach(({ frame }, i) => {
        noteGivenItems(results[i]!.values());
        for (const o of outputs) o.write(frame, results[i]!.get(o.name) ?? null);
        if (automatic) storeActionOutputs(b, el.name, frame, results[i]!, action.outputs);
      });
    },
  };

  return {
    name: el.name,
    run(fr) {
      const request: Request = new Map(inputs.map((i) => [i.name, withoutText(i.read(fr))]));
      for (const [name, value] of request) if (!hasRecordedScale(value)) throw flowGap(fr, el.name, `the scale of the number passed to ${name}`);
      return { batch, request, then: next(), ...faultPath(onFault) };
    },
  };
}
