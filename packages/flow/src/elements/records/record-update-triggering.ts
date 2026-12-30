// Flow runner: the Update Records element of the record that triggered the flow (`inputReference` `$Record` with `inputAssignments`): one update of that record by the fields assigned (cases dml/190-195).

import { hasChild, type FlowElement } from '@napex/schema';
import { findField, getField, newSObject, setField, sobjectOf } from '@napex/apex-model';
import type { Build, Element } from '../../running/compiled.ts';
import { dmlBatch } from '../../running/dml-batch.ts';
import { UPDATE, faultPath } from '../../running/fault.ts';
import { flowGap } from '../../running/gap.ts';
import { compileAssignedFields } from './assigned-fields.ts';
import { writeSavedField } from '../../resources/field-write.ts';

export function compileTriggeringUpdate(b: Build, el: FlowElement): Element {
  const fields = compileAssignedFields(b, el);
  const next = b.link(el.node);
  const onFault = hasChild(el.node, 'faultConnector') ? b.link(el.node, 'faultConnector') : undefined;
  const batch = dmlBatch(el.name, 'update', onFault ? UPDATE : undefined);
  return {
    name: el.name,
    run(fr) {
      const triggering = fr.record && sobjectOf(fr.record);
      if (!triggering) throw flowGap(fr, el.name, 'Update Records of $Record in a flow without a triggering record');
      const describe = triggering.describe;
      if (fr.recordWritable && !fr.recordIsCopy) {
        for (const { field, read, origin } of fields) {
          const f = findField(describe, field);
          if (!f) throw flowGap(fr, el.name, `field ${field} of ${describe.name}`);
          writeSavedField({ frame: fr, element: el.name, origin }, triggering, f, read(fr));
        }
        return next();
      }
      const row = newSObject(describe);
      const s = sobjectOf(row)!;
      const id = findField(describe, 'Id')!;
      setField(s, id, getField(triggering, id));
      if (!fields.length) {
        for (const slot of triggering.fields.values()) {
          const f = findField(describe, slot.name);
          if (f && f !== id && f.updateable) setField(s, f, slot.value);
        }
      }
      for (const { field, read, origin } of fields) {
        const f = findField(describe, field);
        if (!f) throw flowGap(fr, el.name, `field ${field} of ${describe.name}`);
        writeSavedField({ frame: fr, element: el.name, origin }, s, f, read(fr));
      }
      return { batch, request: [row], then: next(), ...faultPath(onFault) };
    },
  };
}
