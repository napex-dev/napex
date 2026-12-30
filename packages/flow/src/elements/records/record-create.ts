// Flow runner: the Create Records element, for one record built from field assignments or for the records of a variable: the interviews that reach it together insert in one DML statement (cases dml/170, 171).

import { childText, hasChild, type FlowElement } from '@napex/schema';
import { findField, getField, newSObject, sobjectOf, string, type ApexObject } from '@napex/apex-model';
import { itemsOf, recordsIn } from '../../resources/collections.ts';
import type { Build, Element, Write } from '../../running/compiled.ts';
import { dmlBatch } from '../../running/dml-batch.ts';
import { faultPath } from '../../running/fault.ts';
import { flowGap } from '../../running/gap.ts';
import { NOT_CREATED, storesCreatedId } from '../../resources/created-id.ts';
import { compileRead, compileWrite } from '../../resources/references.ts';
import { compileAssignedFields } from './assigned-fields.ts';

export function compileRecordCreate(b: Build, el: FlowElement): Element {
  const object = childText(el.node, 'object') ?? '';
  const onFault = hasChild(el.node, 'faultConnector') ? b.link(el.node, 'faultConnector') : undefined;
  const assignFields = compileAssignedFields(b, el);
  const input = childText(el.node, 'inputReference');
  const readInput = input ? compileRead(b, el.name, input) : undefined;
  const idTo = childText(el.node, 'assignRecordIdToReference');
  const writeId: Write | undefined = idTo ? compileWrite(b, el.name, idTo) : undefined;
  const store = storesCreatedId(el) ? b.slotOf(el.name) : undefined;
  const next = b.link(el.node);
  const idOf = (row: ApexObject) => {
    const s = sobjectOf(row)!;
    const id = getField(s, findField(s.describe, 'Id')!);
    return id === null ? null : string(String((id as { v: unknown }).v));
  };
  const batch = dmlBatch(el.name, 'insert', 'create records', (settled) => {
    for (const { frame, request, fault } of settled) {
      const [row] = request;
      if (store !== undefined) frame.slots[store] = fault ? NOT_CREATED : idOf(row!);
      if (writeId && !readInput && !fault) writeId(frame, idOf(row!));
    }
  });
  return {
    name: el.name,
    run(fr) {
      if (readInput) {
        const given = readInput(fr);
        const rows = recordsIn(given);
        if (!rows.length) {
          const items = itemsOf(given);
          if (!items.length || items.some((item) => item !== null) || fr.record) throw flowGap(fr, el.name, 'Create Records of no record');
          fr.host.countDml(1);
          return next();
        }
        return { batch, request: rows, then: next(), ...faultPath(onFault) };
      }
      const describe = fr.host.sobject(object);
      if (!describe) throw flowGap(fr, el.name, `Create Records of ${object}`);
      const row = newSObject(describe);
      assignFields(fr, sobjectOf(row)!);
      return { batch, request: [row], then: next(), ...faultPath(onFault) };
    },
  };
}
