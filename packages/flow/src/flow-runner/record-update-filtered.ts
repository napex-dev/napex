// Flow runner: the Update Records element that finds its records by `<filters>`: it queries the object, assigns the input assignments to every match and saves them in one statement (case dml/239).

import { childText, childrenNamed, hasChild, type FlowElement } from '@napex/mirror';
import { fieldValue, findField, getField, newSObject, setField, sobjectOf, type ApexObject, type Query } from '@napex/plugin-api';
import type { Build } from './compile.ts';
import type { Batch, Element, Entry, Frame } from './compiled.ts';
import { dmlBatch } from './dml-batch.ts';
import { flowGap } from './gap.ts';
import { compileFilters, conditionOf, filterLogicOf, joinOf } from './record-filter.ts';
import { compileValue, type Read } from './references.ts';

/**
 * Queries `object` by the filters (the values read when the interview gets here, the Id of each match only) and updates every match by the
 * assigned fields alone, as a record of its own with the Id and those fields. No match updates nothing. The interviews that reach the
 * element together query as one counted query and update all their matches in one DML statement. A fault connector, an operator or a
 * filter logic that is not built raise their gap when the element runs; what the org says when this save fails is unrecorded.
 */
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
      const { ctx, services } = entries[0]!.frame;
      const found = services!.queryMany(ctx, entries.map((e) => e.request));
      const matched: Entry<ApexObject[]>[] = entries.map(({ frame }, i) => ({ frame, request: found[i]!.map((match) => updateOf(frame, el.name, match, fields)) }));
      const updating = matched.filter((e) => e.request.length);
      if (updating.length) save.perform(updating);
    },
  };
  return {
    name: el.name,
    run(fr) {
      if (unbuilt) throw flowGap(fr, el.name, `Update Records with filters and ${unbuilt}`);
      if (!fr.services) throw flowGap(fr, el.name, 'Update Records in a flow that runs without the save');
      const describe = fr.ctx.sobject(object);
      if (!describe) throw flowGap(fr, el.name, `Update Records of ${object}`);
      const where = conditionOf(fr, el.name, filters, join!);
      return { batch, request: { from: describe.name, select: [{ kind: 'field', path: ['Id'] }], ...(where && { where }), orderBy: [] }, then: next() };
    },
  };
}

/** The record the save updates for one match: its Id and the assigned fields, so the save stores what the flow set and nothing else. */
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
    setField(s, f, fieldValue(describe, f, read(fr)));
  }
  return row;
}
