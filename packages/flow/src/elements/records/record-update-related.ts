// Flow runner: the Update Records element of the records related to the triggering record (`$Record.<relationship>`), its parent or its children: one query finds them for the save, and one statement writes each distinct row once (flow questions of #177). Before a delete it writes the parent where it meets `<filters>` (flow questions of #176).

import { childText, childrenNamed, hasChild, type FlowElement } from '@napex/schema';
import { feature, safeToShow, referenceName, findChildRelationship, findField, findRelationship, getField, newSObject, setField, sobjectOf, type Query, type QueryCondition, type SObjectDescribe, type Value } from '@napex/apex-model';
import type { Batch, Build, Element, Frame } from '../../running/compiled.ts';
import { dmlBatch } from '../../running/dml-batch.ts';
import { faultPath } from '../../running/fault.ts';
import { flowGap, gapElement } from '../../running/gap.ts';
import { recordsIn } from '../../resources/collections.ts';
import { joinOf } from '../../resources/conditions.ts';
import type { Written } from '../../resources/flow-reference.ts';
import { compileAssignedFields } from './assigned-fields.ts';
import { compileFilters, conditionOf, filterLogicOf } from './record-filter.ts';
import { queryBatch, type Asked } from './query-batch.ts';

interface Related {
  object: SObjectDescribe;
  by: string;
  value: Value;
}

function relatedTo(fr: Frame, element: string, relationship: string, filtered: boolean): Related | null {
  const gap = () => flowGap(fr, element, `Update Records of $Record.${relationship}${filtered ? ' with filters' : ''}`);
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
  if (!object || lookup?.referenceTo?.length !== 1 || filtered) throw gap();
  return { object, by: lookup.name, value: getField(triggering, findField(describe, 'Id')!) };
}

export function compileRelatedUpdate(b: Build, el: FlowElement, { written: input, path: [relationship = '', ...further] }: Written): Element {
  const filters = childrenNamed(el.node, 'filters');
  const filtered = !!filters.length;
  const unasked = filters.find((f) => childText(f, 'operator') !== 'EqualTo' || !f.children.some((c) => c.name === 'value' && c.children[0]?.name === 'booleanValue'));
  const [needed, phase] = filtered ? ['RecordBeforeDelete', 'a before-delete flow'] : ['RecordAfterSave', 'an after-save flow'];
  const logic = filterLogicOf(el);
  const join = joinOf(logic, filters.length);
  const unbuilt =
    (hasChild(el.node, 'inputAssignments') ? undefined : feature`with no inputAssignments`) ??
    (further.length ? feature`with inputReference ${referenceName(input)}` : undefined) ??
    (b.def.start.triggerType === needed ? undefined : feature`with ${safeToShow(filtered ? 'filters and ' : '')}inputReference ${referenceName(input)} outside ${safeToShow(phase!)}`) ??
    (unasked ? feature`with a filter on ${referenceName(input)} that is not Equal To a checkbox value` : undefined) ??
    (join ? undefined : feature`with filter logic ${logic}`);
  const compiled = compileFilters(b, el);
  const assignFields = compileAssignedFields(b, el);
  const next = b.link(el.node);
  const slot = b.slotOf(`${el.name} related`);
  const save = dmlBatch('update');
  const onFault = hasChild(el.node, 'faultConnector') ? b.link(el.node, 'faultConnector') : undefined;
  const find: Batch<Asked> = queryBatch(el.name, (found) => {
    for (const { frame, query, rows } of found) frame.slots[slot] = frame.host.listOf(query.from, rows);
  });
  if (unbuilt) return gapElement(b, el.name, feature`Update Records ${unbuilt}`);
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
      return rows.length || filtered ? { batch: save, request: rows, then: next(), ...faultPath(onFault) } : next();
    },
  };
  return {
    name: el.name,
    run(fr) {
      if (!fr.record) throw flowGap(fr, el.name, `Update Records of ${input} in a flow without a triggering record`);
      const related = relatedTo(fr, el.name, relationship, filtered);
      if (related === null) return next();
      const linked: QueryCondition = { kind: 'compare', path: [related.by], op: '=', value: related.value };
      const condition = conditionOf(fr, el.name, related.object, compiled, join!);
      if ('refusal' in condition) throw flowGap(fr, el.name, `a refused record filter of Update Records of ${input}`);
      const where: QueryCondition = condition.where ? { kind: 'and', items: [linked, condition.where] } : linked;
      const query: Query = { from: related.object.name, select: [{ kind: 'field', path: ['Id'] }], where, orderBy: [] };
      return { batch: find, request: { query }, then: update };
    },
  };
}
