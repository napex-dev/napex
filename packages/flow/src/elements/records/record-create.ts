// Flow runner: the Create Records element, for one record built from field assignments or for the records of a variable: the interviews that reach it together insert in one DML statement, where one that holds no record counts as one row (cases dml/170, 171, flow questions of #193). The records of a variable are inserted as copies, and their Ids are then held by the variable or the Apex action output the element names (flow questions of #251 and #201); an org gives a subflow's stored output its Id too (P_create_id of #185), which is not built, so that a flow that names such an output anywhere else stops with a Gap (#295).

import { childText, hasChild, type FlowElement } from '@napex/schema';
import { feature, findField, getField, newSObject, ref, sobjectOf, string, type ApexObject, type Value } from '@napex/apex-model';
import { copyToCollect, itemsOf, recordsIn, withCopy } from '../../resources/collections.ts';
import type { Build, Element, Write } from '../../running/compiled.ts';
import { dmlBatch } from '../../running/dml-batch.ts';
import { faultPath } from '../../running/fault.ts';
import { flowGap, gapElement } from '../../running/gap.ts';
import { NOT_CREATED, publishesEvent } from '../../resources/created-id.ts';
import { automaticOutput, namedMoreThanOnce } from '../../resources/automatic-output.ts';
import { kindOfElement, resourceNamed } from '../../resources/flow-reference.ts';
import { compileRead, compileWrite } from '../../resources/references.ts';
import { slotHolding } from '../../resources/resource-slot.ts';
import { compileAssignedFields } from './assigned-fields.ts';

const holdsRecord = (v: Value): boolean => v?.t === 'Ref' && !!sobjectOf(v.v);

function emptyOwner(row: ApexObject): boolean {
  const owner = sobjectOf(row)!.fields.get('ownerid');
  return !!owner && (owner.value === null || (owner.value.t === 'String' && owner.value.v === ''));
}

export function compileRecordCreate(b: Build, el: FlowElement): Element {
  const object = childText(el.node, 'object') ?? '';
  const onFault = hasChild(el.node, 'faultConnector') ? b.link(el.node, 'faultConnector') : undefined;
  const assignFields = compileAssignedFields(b, el);
  const input = childText(el.node, 'inputReference');
  const readInput = input ? compileRead(b, el.name, input) : undefined;
  const output = input ? automaticOutput(b, input) : undefined;
  const stored = output?.element.kind === 'subflows';
  const holder = output?.element.kind === 'actionCalls' ? output.slot : input ? slotHolding(b, resourceNamed(b.def, input)) : undefined;
  if (stored && namedMoreThanOnce(b, input!)) return gapElement(b, el.name, feature`Create Records of ${input!}, an output stored under an element's name that the flow names elsewhere too`);
  const idTo = childText(el.node, 'assignRecordIdToReference');
  if (idTo && !input && publishesEvent(el)) return gapElement(b, el.name, feature`the Id of a published platform event`);
  const writeId: Write | undefined = idTo ? compileWrite(b, el.name, idTo) : undefined;
  const store = kindOfElement(el) === 'created id' ? b.slotOf(el.name) : undefined;
  const next = b.link(el.node);
  const idOf = (row: ApexObject) => {
    const s = sobjectOf(row)!;
    const field = findField(s.describe, 'Id');
    const id = field ? getField(s, field) : null;
    return id === null ? null : string(String((id as { v: unknown }).v));
  };
  const batch = dmlBatch('insert', (settled) => {
    for (const { frame, request, fault } of settled) {
      const [row] = request;
      if (!row) continue;
      if (fault && onFault && request.length > 1) throw flowGap(frame, el.name, 'Create Records of a list the org refuses, with a fault path');
      if (holder !== undefined && !fault && holdsRecord(frame.slots[holder]!)) frame.slots[holder] = ref(row!);
      if (store !== undefined) frame.slots[store] = fault ? NOT_CREATED : idOf(row!);
      if (writeId && !readInput && !fault) writeId(frame, idOf(row!));
    }
  });
  return {
    name: el.name,
    run(fr) {
      if (readInput) {
        const given = readInput(fr);
        let rows = recordsIn(given);
        if (!rows.length) {
          if (fr.onEvent || (fr.record && itemsOf(given).length)) throw flowGap(fr, el.name, 'Create Records of no record');
          return { batch, request: rows, then: next(), ...faultPath(onFault) };
        }
        if (rows.some(emptyOwner)) throw flowGap(fr, el.name, 'Create Records of a record whose OwnerId is empty');
        if (stored) rows = rows.map(withCopy);
        else if (holder !== undefined && holdsRecord(given)) rows = recordsIn(copyToCollect(given));
        else if (holder !== undefined) {
          fr.slots[holder] = fr.host.typedList(sobjectOf(rows[0]!)!.describe.name, itemsOf(given).map(copyToCollect));
          rows = recordsIn(fr.slots[holder]!);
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
