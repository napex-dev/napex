// Flow runner: the Update Records element of the record that triggered the flow (`inputReference` `$Record` with `inputAssignments`): one update of that record by the fields assigned (cases dml/190-195). With `<filters>`, in an after-save flow, the record is judged as a Decision would judge it, with no query, and written only if it meets them; the interviews that do not wait at the element with the others. The org judges a field that the flow wrote before as it was written, which is not built (flow questions of #176).

import { childText, childrenNamed, hasChild, type FlowElement, type XmlNode } from '@napex/schema';
import { feature, platformName, type Feature, findField, getField, newSObject, setField, sobjectOf } from '@napex/apex-model';
import type { Build, Element } from '../../running/compiled.ts';
import { dmlBatch } from '../../running/dml-batch.ts';
import { faultPath } from '../../running/fault.ts';
import { flowGap, gapElement } from '../../running/gap.ts';
import { compileConditions, type Test } from '../../resources/conditions.ts';
import { compileAssignedFields } from './assigned-fields.ts';
import { filterLogicOf } from './record-filter.ts';

const FILTERS = new Set(['EqualTo', 'NotEqualTo', 'IsNull']);

const node = (name: string, children: XmlNode[] = [], text = ''): XmlNode => ({ name, attrs: {}, children, text });

function asCondition(filter: XmlNode): XmlNode {
  const value = filter.children.find((c) => c.name === 'value');
  return node('conditions', [
    node('leftValueReference', [], `$Record.${childText(filter, 'field')}`),
    node('operator', [], childText(filter, 'operator')),
    ...(value ? [node('rightValue', value.children)] : []),
  ]);
}

function compileMet(b: Build, el: FlowElement): Test | Feature {
  const filters = childrenNamed(el.node, 'filters');
  if (b.def.start.triggerType !== 'RecordAfterSave') return feature`filters and inputReference $Record outside an after-save flow`;
  const other = filters.map((f) => childText(f, 'operator') ?? '').find((operator) => !FILTERS.has(operator));
  if (other !== undefined) return feature`filter operator ${platformName(other)} on $Record`;
  return compileConditions(b, el.name, node('filters', [node('conditionLogic', [], filterLogicOf(el)), ...filters.map(asCondition)]));
}

export function compileTriggeringUpdate(b: Build, el: FlowElement): Element {
  const assignFields = compileAssignedFields(b, el);
  const next = b.link(el.node);
  const onFault = hasChild(el.node, 'faultConnector') ? b.link(el.node, 'faultConnector') : undefined;
  const batch = dmlBatch('update');
  if (!b.def.start.object) return gapElement(b, el.name, feature`Update Records of $Record in a flow without a triggering record`);
  const met = hasChild(el.node, 'filters') ? compileMet(b, el) : undefined;
  if (typeof met === 'object') return gapElement(b, el.name, feature`Update Records with ${met}`);
  if (met && !hasChild(el.node, 'inputAssignments')) return gapElement(b, el.name, feature`Update Records with filters and no inputAssignments`);
  const tested = childrenNamed(el.node, 'filters').map((f) => childText(f, 'field') ?? '');
  const assigned = childrenNamed(el.node, 'inputAssignments').map((a) => (childText(a, 'field') ?? '').toLowerCase());
  return {
    name: el.name,
    run(fr) {
      if (!fr.record) throw flowGap(fr, el.name, 'Update Records of $Record in a flow without a triggering record');
      if (met) {
        const written = tested.find((field) => fr.recordWritten?.has(field.toLowerCase()));
        if (written) throw flowGap(fr, el.name, `a filter on ${written}, a field of $Record that the flow updated before`);
        if (!met(fr)) return { batch, request: [], then: next(), ...faultPath(onFault) };
      }
      const triggering = sobjectOf(fr.record)!;
      const describe = triggering.describe;
      if (fr.recordWritable && !fr.recordIsCopy) {
        assignFields(fr, triggering);
        return next();
      }
      const row = newSObject(describe);
      const s = sobjectOf(row)!;
      const id = findField(describe, 'Id')!;
      setField(s, id, getField(triggering, id));
      if (!hasChild(el.node, 'inputAssignments')) {
        for (const slot of triggering.fields.values()) {
          const f = findField(describe, slot.name);
          if (f && f !== id && f.updateable) setField(s, f, slot.value);
        }
      }
      assignFields(fr, s);
      for (const field of assigned) (fr.recordWritten ??= new Set()).add(field);
      return { batch, request: [row], then: next(), ...faultPath(onFault) };
    },
  };
}
