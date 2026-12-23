// Flow runner: the Create Records element, for one record built from field assignments or for the records of a variable: the interviews that reach it together insert in one DML statement (cases dml/170, 171).

import { childText, childrenNamed, hasChild, type FlowElement } from '@napex/mirror';
import { fieldValue, findField, getField, newSObject, ref, setField, sobjectOf, string, type ApexObject } from '@napex/plugin-api';
import { recordsIn } from './collections.ts';
import type { Build } from './compile.ts';
import type { Element } from './compiled.ts';
import { dmlBatch } from './dml-batch.ts';
import { faultPath } from './fault.ts';
import { flowGap } from './gap.ts';
import { compileRead, compileValue, compileWrite, type Read, type Write } from './references.ts';

/**
 * With `inputReference` the records of that variable are inserted; otherwise one record of `object` is built from `inputAssignments`.
 * `assignRecordIdToReference` gets the new Id; `storeOutputAutomatically` stores the new record in a variable named like the element.
 */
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
      if (!fr.services) throw flowGap(fr, el.name, 'Create Records in a flow that runs without the save');
      if (readInput) {
        const rows = recordsIn(readInput(fr));
        if (!rows.length) throw flowGap(fr, el.name, 'Create Records of no record');
        return { batch, request: rows, then: next(), ...faultPath(onFault) };
      }
      const describe = fr.ctx.sobject(object);
      if (!describe) throw flowGap(fr, el.name, `Create Records of ${object}`);
      const row = newSObject(describe);
      const s = sobjectOf(row)!;
      for (const { field, read } of fields) {
        const f = findField(describe, field);
        if (!f) throw flowGap(fr, el.name, `field ${field} of ${object}`);
        setField(s, f, fieldValue(describe, f, read(fr)));
      }
      return { batch, request: [row], then: next(), ...faultPath(onFault) };
    },
  };
}
