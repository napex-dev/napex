// Flow runner: the Create Records element, for one record built from field assignments or for the records of a variable: the interviews that reach it together insert in one DML statement (cases dml/170, 171).

import { childText, childrenNamed, hasChild, type FlowElement } from '@napex/schema';
import { findField, getField, newSObject, ref, sobjectOf, string, type ApexObject } from '@napex/apex-model';
import { recordsIn } from '../../resources/collections.ts';
import type { Build, Element, Read, Write } from '../../running/compiled.ts';
import { dmlBatch } from '../../running/dml-batch.ts';
import { faultPath } from '../../running/fault.ts';
import { flowGap } from '../../running/gap.ts';
import { compileRead, compileValue, compileWrite } from '../../resources/references.ts';
import { writeSavedField } from '../../resources/field-write.ts';

export function compileRecordCreate(b: Build, el: FlowElement): Element {
  const object = childText(el.node, 'object') ?? '';
  const onFault = hasChild(el.node, 'faultConnector') ? b.link(el.node, 'faultConnector') : undefined;
  const fields: { field: string; read: Read }[] = childrenNamed(el.node, 'inputAssignments').map((a) => ({ field: childText(a, 'field') ?? '', read: compileValue(b, el.name, a.children.find((c) => c.name === 'value')) }));
  const input = childText(el.node, 'inputReference');
  const readInput = input ? compileRead(b, el.name, input) : undefined;
  const idTo = childText(el.node, 'assignRecordIdToReference');
  const writeId: Write | undefined = idTo ? compileWrite(b, el.name, idTo) : undefined;
  const store = childText(el.node, 'storeOutputAutomatically') === 'true' ? b.slotOf(el.name) : undefined;
  const next = b.link(el.node);
  const idOf = (row: ApexObject) => {
    const s = sobjectOf(row)!;
    const id = getField(s, findField(s.describe, 'Id')!);
    return id === null ? null : string(String((id as { v: unknown }).v));
  };
  const batch = dmlBatch(el.name, 'insert', 'create records', (saved) => {
    for (const { frame, request } of saved) {
      const [row] = request;
      if (store !== undefined && !readInput) frame.slots[store] = ref(row!);
      if (writeId && !readInput) writeId(frame, idOf(row!));
    }
  });
  return {
    name: el.name,
    run(fr) {
      if (readInput) {
        const rows = recordsIn(readInput(fr));
        if (!rows.length) throw flowGap(fr, el.name, 'Create Records of no record');
        return { batch, request: rows, then: next(), ...faultPath(onFault) };
      }
      const describe = fr.host.sobject(object);
      if (!describe) throw flowGap(fr, el.name, `Create Records of ${object}`);
      const row = newSObject(describe);
      const s = sobjectOf(row)!;
      for (const { field, read } of fields) {
        const f = findField(describe, field);
        if (!f) throw flowGap(fr, el.name, `field ${field} of ${object}`);
        writeSavedField(s, f, read(fr));
      }
      return { batch, request: [row], then: next(), ...faultPath(onFault) };
    },
  };
}
