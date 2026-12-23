// Flow runner: the Update Records element of the record that triggered the flow (`inputReference` `$Record` with `inputAssignments`): one update of that record by the fields assigned (cases dml/190-195).

import { childText, childrenNamed, hasChild, type FlowElement } from '@napex/mirror';
import { fieldValue, findField, getField, newSObject, setField, sobjectOf } from '@napex/plugin-api';
import type { Build } from './compile.ts';
import type { Element } from './compiled.ts';
import { dmlBatch } from './dml-batch.ts';
import { UPDATE, faultPath } from './fault.ts';
import { flowGap } from './gap.ts';
import { compileValue, type Read } from './references.ts';

/**
 * Updates the triggering record by the assigned fields only: a record of its own with the Id and those fields, so the save
 * stores what the flow set and nothing else. The interviews that reach it together update in one DML statement. The save is a new one:
 * its before-save flows, triggers and checks run, its after-save flows do not (the order of execution's recursion rule).
 */
export function compileTriggeringUpdate(b: Build, el: FlowElement): Element {
  const fields: { field: string; read: Read }[] = childrenNamed(el.node, 'inputAssignments').map((a) => ({ field: childText(a, 'field') ?? '', read: compileValue(b, el.name, a.children.find((c) => c.name === 'value')) }));
  const next = b.link(el.node);
  // A failed save goes the fault connector's way, with the text of case dml/307. What the org says of one nothing handles is unrecorded: that failed save is a gap.
  const onFault = hasChild(el.node, 'faultConnector') ? b.link(el.node, 'faultConnector') : undefined;
  const batch = dmlBatch(el.name, 'update', onFault ? UPDATE : undefined);
  return {
    name: el.name,
    run(fr) {
      if (!fr.services) throw flowGap(fr, el.name, 'Update Records in a flow that runs without the save');
      const triggering = fr.record && sobjectOf(fr.record);
      if (!triggering) throw flowGap(fr, el.name, 'Update Records of $Record in a flow without a triggering record');
      const describe = triggering.describe;
      if (fr.recordWritable && !fr.recordIsCopy) {
        // A before-save flow has no save of its own: the fields are set on the record about to be saved (case dml/255).
        for (const { field, read } of fields) {
          const f = findField(describe, field);
          if (!f) throw flowGap(fr, el.name, `field ${field} of ${describe.name}`);
          setField(triggering, f, fieldValue(describe, f, read(fr)));
        }
        return next();
      }
      const row = newSObject(describe);
      const s = sobjectOf(row)!;
      const id = findField(describe, 'Id')!;
      setField(s, id, getField(triggering, id));
      // With no fields assigned the element saves `$Record` as the flow holds it: the writable fields of its copy, with the flow's own assignments to it (case dml/258).
      if (!fields.length) {
        for (const slot of triggering.fields.values()) {
          const f = findField(describe, slot.name);
          if (f && f !== id && f.updateable) setField(s, f, slot.value);
        }
      }
      for (const { field, read } of fields) {
        const f = findField(describe, field);
        if (!f) throw flowGap(fr, el.name, `field ${field} of ${describe.name}`);
        setField(s, f, fieldValue(describe, f, read(fr)));
      }
      return { batch, request: [row], then: next(), ...faultPath(onFault) };
    },
  };
}
