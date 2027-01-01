// Flow runner: the Update Records element that finds its records by `<filters>`: it queries the object, assigns the input assignments to every match and saves them in one statement (case dml/239).

import { childText, hasChild, type FlowElement } from '@napex/schema';
import { feature, findField, getField, newSObject, setField, sobjectOf, type ApexObject, type Query } from '@napex/apex-model';
import type { Batch, Build, Element, Entry, Frame } from '../../running/compiled.ts';
import { dmlBatch } from '../../running/dml-batch.ts';
import { faultPath, queryFault } from '../../running/fault.ts';
import { flowGap, gapElement } from '../../running/gap.ts';
import { queryBatch, type Asked } from './query-batch.ts';
import { compileFilters, conditionOf, filterLogicOf, refusedQuery } from './record-filter.ts';
import { joinOf } from '../../resources/conditions.ts';
import { compileAssignedFields, type AssignFields } from './assigned-fields.ts';

export function compileFilteredUpdate(b: Build, el: FlowElement): Element {
  const object = childText(el.node, 'object') ?? '';
  const logic = filterLogicOf(el);
  const filters = compileFilters(b, el);
  const join = joinOf(logic, filters.length);
  const unbuilt = (hasChild(el.node, 'inputReference') ? feature`inputReference` : undefined) ?? (join ? undefined : feature`filter logic ${logic}`) ?? (hasChild(el.node, 'inputAssignments') ? undefined : feature`no inputAssignments`);
  const assignFields = compileAssignedFields(b, el);
  const next = b.link(el.node);
  const save = dmlBatch('update');
  const onFault = hasChild(el.node, 'faultConnector') ? b.link(el.node, 'faultConnector') : undefined;
  const batch: Batch<Asked> = queryBatch(el.name, (found) => {
    const matched = found.map(({ frame, rows, entry }) => ({ asked: entry, saving: { frame, request: rows.map((match) => updateOf(frame, match, assignFields)) } as Entry<ApexObject[]> })).filter((m) => m.saving.request.length);
    if (!matched.length) return;
    save.perform(matched.map((m) => m.saving));
    for (const { asked, saving } of matched) asked.fault = saving.fault;
  }, !!onFault);
  if (unbuilt) return gapElement(b, el.name, feature`Update Records with filters and ${unbuilt}`);
  return {
    name: el.name,
    run(fr) {
      const describe = fr.host.sobject(object);
      if (!describe) throw flowGap(fr, el.name, `Update Records of ${object}`);
      const condition = conditionOf(fr, el.name, describe, filters, join!);
      if ('refusal' in condition) {
        const refused = refusedQuery(fr, el.name, condition.refusal, { doing: 'update records', object: describe.name, selected: () => [], tail: () => ({ text: 'LIMIT 10001', ends: true }) });
        return { batch, request: { fault: queryFault(fr, el.name, refused) }, then: next(), ...faultPath(onFault) };
      }
      const query: Query = { from: describe.name, select: [{ kind: 'field', path: ['Id'] }], ...(condition.where && { where: condition.where }), orderBy: [] };
      return { batch, request: { query, ...(condition.doubt && { doubt: condition.doubt }) }, then: next(), ...faultPath(onFault) };
    },
  };
}

function updateOf(fr: Frame, match: ApexObject, assignFields: AssignFields): ApexObject {
  const matched = sobjectOf(match)!;
  const describe = matched.describe;
  const row = newSObject(describe);
  const s = sobjectOf(row)!;
  const id = findField(describe, 'Id')!;
  setField(s, id, getField(matched, id));
  assignFields(fr, s);
  return row;
}
