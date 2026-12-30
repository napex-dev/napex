// Flow runner: the Update Records element that finds its records by `<filters>`: it queries the object, assigns the input assignments to every match and saves them in one statement (case dml/239).

import { childText, childrenNamed, hasChild, type FlowElement } from '@napex/schema';
import { findField, getField, newSObject, setField, sobjectOf, type ApexObject, type Query } from '@napex/apex-model';
import type { Batch, Build, Element, Entry, Frame, Read } from '../../running/compiled.ts';
import { dmlBatch } from '../../running/dml-batch.ts';
import { flowGap } from '../../running/gap.ts';
import { compileFilters, conditionOf, filterLogicOf } from './record-filter.ts';
import { joinOf } from '../../resources/conditions.ts';
import { compileValue } from '../../resources/references.ts';
import { writeField } from '../../resources/field-write.ts';

export function compileFilteredUpdate(b: Build, el: FlowElement): Element {
  const object = childText(el.node, 'object') ?? '';
  const logic = filterLogicOf(el);
  const filters = compileFilters(b, el);
  const join = joinOf(logic, filters.length);
  const unbuilt = ['faultConnector', 'inputReference'].find((tag) => hasChild(el.node, tag)) ?? (join ? undefined : `filter logic ${logic}`) ?? (hasChild(el.node, 'inputAssignments') ? undefined : 'no inputAssignments');
  const fields: { field: string; read: Read }[] = childrenNamed(el.node, 'inputAssignments').map((a) => ({ field: childText(a, 'field') ?? '', read: compileValue(b, el.name, a.children.find((c) => c.name === 'value')) }));
  const next = b.link(el.node);
  const save = dmlBatch(el.name, 'update', undefined);
  const batch: Batch<Query> = {
    perform(entries) {
      const found = entries[0]!.frame.host.queryMany(entries.map((e) => e.request));
      const matched: Entry<ApexObject[]>[] = entries.map(({ frame }, i) => ({ frame, request: found[i]!.map((match) => updateOf(frame, el.name, match, fields)) }));
      const updating = matched.filter((e) => e.request.length);
      if (updating.length) save.perform(updating);
    },
  };
  return {
    name: el.name,
    run(fr) {
      if (unbuilt) throw flowGap(fr, el.name, `Update Records with filters and ${unbuilt}`);
      const describe = fr.host.sobject(object);
      if (!describe) throw flowGap(fr, el.name, `Update Records of ${object}`);
      const where = conditionOf(fr, el.name, describe, filters, join!);
      return { batch, request: { from: describe.name, select: [{ kind: 'field', path: ['Id'] }], ...(where && { where }), orderBy: [] }, then: next() };
    },
  };
}

function updateOf(fr: Frame,element: string, match: ApexObject, fields: { field: string; read: Read }[]): ApexObject {
  const matched = sobjectOf(match)!;
  const describe = matched.describe;
  const row = newSObject(describe);
  const s = sobjectOf(row)!;
  const id = findField(describe, 'Id')!;
  setField(s, id, getField(matched, id));
  for (const { field, read } of fields) {
    const f = findField(describe, field);
    if (!f) throw flowGap(fr, element, `field ${field} of ${describe.name}`);
    writeField(s, f, read(fr));
  }
  return row;
}
