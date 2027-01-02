// Flow runner: the Delete Records element for the record that triggered an after-save flow (#194) and for the records of a variable (case dml/174, flow questions of #193): the interviews that reach it together delete in one DML statement.

import { childText, hasChild, type FlowElement } from '@napex/schema';
import { feature, findField, getField, newSObject, setField, sobjectOf } from '@napex/apex-model';
import type { Build, Element } from '../../running/compiled.ts';
import { ofTriggeringRecord, resourceNamed } from '../../resources/flow-reference.ts';
import { compileVariableDml, dmlBatch } from '../../running/dml-batch.ts';
import { faultPath } from '../../running/fault.ts';
import { flowGap, gapElement } from '../../running/gap.ts';

export function compileRecordDelete(b: Build, el: FlowElement): Element {
  const input = resourceNamed(b.def, childText(el.node, 'inputReference') ?? '');
  if (input && ofTriggeringRecord(input) && !hasChild(el.node, 'filters')) return compileTriggeringDelete(b, el);
  return compileVariableDml(b, el, { statement: 'delete', label: 'Delete Records', unbuilt: ['filters'] });
}

function compileTriggeringDelete(b: Build, el: FlowElement): Element {
  if (b.def.start.triggerType !== 'RecordAfterSave') return gapElement(b, el.name, feature`Delete Records with inputReference $Record outside an after-save flow`);
  const next = b.link(el.node);
  const onFault = hasChild(el.node, 'faultConnector') ? b.link(el.node, 'faultConnector') : undefined;
  const batch = dmlBatch('delete');
  return {
    name: el.name,
    run(fr) {
      const triggering = fr.record && sobjectOf(fr.record);
      if (!triggering) throw flowGap(fr, el.name, 'Delete Records of $Record in a flow without a triggering record');
      const row = newSObject(triggering.describe);
      const id = findField(triggering.describe, 'Id')!;
      setField(sobjectOf(row)!, id, getField(triggering, id));
      return { batch, request: [row], then: next(), ...faultPath(onFault) };
    },
  };
}
