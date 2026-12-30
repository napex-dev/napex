// Flow runner: the Update Records element of the records related to the triggering record (`$Record.<relationship>`), its parent or its children: one query finds them for the save, and one statement writes each distinct row once (flow questions of #177).

import { childText, hasChild, type FlowElement } from '@napex/schema';
import { findChildRelationship, findField, findRelationship, getField, newSObject, setField, sobjectOf, type ApexObject, type Query, type SObjectDescribe, type Value } from '@napex/apex-model';
import type { Batch, Build, Element, Entry, Frame } from '../../running/compiled.ts';
import { dmlBatch } from '../../running/dml-batch.ts';
import { flowGap, gapElement } from '../../running/gap.ts';
import { recordsIn } from '../../resources/collections.ts';
import { compileAssignedFields } from './assigned-fields.ts';
import { queryBatch, type Asked } from './query-batch.ts';

interface Related {
  object: SObjectDescribe;
  by: string;
  value: Value;
}

function relatedTo(fr: Frame, element: string, relationship: string): Related | null {
  const gap = () => flowGap(fr, element, `Update Records of $Record.${relationship}`);
  const triggering = sobjectOf(fr.record!)!;
  const describe = triggering.describe;
  const key = findRelationship(describe, relationship);
  if (key) {
    const [target, ...others] = key.referenceTo ?? [];
    const object = target && !others.length ? fr.host.sobject(target) : undefined;
    if (!object) throw gap();
    const value = getField(triggering, key);
    return value === null ? null : { object, by: 'Id', value };
  }
  const child = findChildRelationship(describe, relationship);
  const object = child && fr.host.sobject(child.childSObject);
  const lookup = object && child.field ? findField(object, child.field) : undefined;
  if (!object || lookup?.referenceTo?.length !== 1) throw gap();
  return { object, by: lookup.name, value: getField(triggering, findField(describe, 'Id')!) };
}

function unwritten(entries: Entry<ApexObject[]>[]): Entry<ApexObject[]>[] {
  const written = new Set<string>();
  return entries.map((entry) => ({
    ...entry,
    request: entry.request.filter((row) => {
      const values = JSON.stringify([...sobjectOf(row)!.fields.values()].map((slot) => [slot.name, slot.value]), (_, v) => (typeof v === 'bigint' ? `${v}n` : v));
      return written.size < written.add(values).size;
    }),
  }));
}

function distinctRows(element: string): Batch<ApexObject[]> {
  const save = dmlBatch(element, 'update', undefined);
  return { perform: (entries) => save.perform(unwritten(entries)) };
}

export function compileRelatedUpdate(b: Build, el: FlowElement): Element {
  const input = childText(el.node, 'inputReference')!;
  const [, relationship = '', ...further] = input.split('.');
  const unbuilt =
    (hasChild(el.node, 'faultConnector') ? 'faultConnector' : undefined) ??
    (hasChild(el.node, 'inputAssignments') ? undefined : 'no inputAssignments') ??
    (further.length ? `inputReference ${input}` : undefined) ??
    (b.def.start.triggerType === 'RecordAfterSave' ? undefined : `inputReference ${input} outside an after-save flow`);
  const assignFields = compileAssignedFields(b, el);
  const next = b.link(el.node);
  const slot = b.slotOf(`${el.name} related`);
  const save = distinctRows(el.name);
  const find: Batch<Asked> = queryBatch(el.name, (found) => {
    for (const { frame, query, rows } of found) frame.slots[slot] = frame.host.listOf(query.from, rows);
  });
  if (unbuilt) return gapElement(b, el.name, `Update Records with ${unbuilt}`);
  const update: Element = {
    name: el.name,
    run(fr) {
      const rows = recordsIn(fr.slots[slot]!).map((match) => {
        const describe = sobjectOf(match)!.describe;
        const row = newSObject(describe);
        const id = findField(describe, 'Id')!;
        setField(sobjectOf(row)!, id, getField(sobjectOf(match)!, id));
        assignFields(fr, sobjectOf(row)!);
        return row;
      });
      return rows.length ? { batch: save, request: rows, then: next() } : next();
    },
  };
  return {
    name: el.name,
    run(fr) {
      const related = fr.record && relatedTo(fr, el.name, relationship);
      if (related === undefined) throw flowGap(fr, el.name, `Update Records of ${input} in a flow without a triggering record`);
      if (related === null) return next();
      const query: Query = { from: related.object.name, select: [{ kind: 'field', path: ['Id'] }], where: { kind: 'compare', path: [related.by], op: '=', value: related.value }, orderBy: [] };
      return { batch: find, request: { query }, then: update };
    },
  };
}
