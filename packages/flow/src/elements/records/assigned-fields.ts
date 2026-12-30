// Flow runner: the fields a Create or Update Records element assigns (`inputAssignments`), each with the reader of its value and where that value comes from. A number, a checkbox or a date written in the element for a text field or a lookup leaves the field empty, but is written as text to the record a before-save flow runs for (flow questions Q_Create, Q_Update and Q_Before of #183).

import { childText, childrenNamed, hasChild, type FlowElement } from '@napex/schema';
import { fieldApexType, findField, sobjectOf, type SObjectState } from '@napex/apex-model';
import type { Build, Frame } from '../../running/compiled.ts';
import { flowGap } from '../../running/gap.ts';
import { originOf } from '../../resources/converted-text.ts';
import { writeSavedField } from '../../resources/field-write.ts';
import { compileTextConstant } from '../../resources/constants.ts';
import { compileValue, compileWrittenValue } from '../../resources/references.ts';

const DATES = new Set(['dateValue', 'dateTimeValue']);
const OF_ITS_OWN_TYPE = new Set(['stringValue', 'elementReference']);

export type AssignFields = (fr: Frame, s: SObjectState) => void;

export function compileAssignedFields(b: Build, el: FlowElement): AssignFields {
  const updatesTriggering = hasChild(el.node, 'inputReference');
  const fields = childrenNamed(el.node, 'inputAssignments').map((a) => {
    const value = a.children.find((c) => c.name === 'value');
    const kind = value?.children[0]?.name;
    const readText = compileTextConstant(b, value) ?? compileWrittenValue(b, el.name, value);
    return { field: childText(a, 'field') ?? '', kind, readText, read: kind && DATES.has(kind) ? compileValue(b, el.name, value) : readText, origin: originOf(b, value) };
  });
  return (fr, s) => {
    for (const { field, kind, read, readText, origin } of fields) {
      const f = findField(s.describe, field);
      if (!f) throw flowGap(fr, el.name, `field ${field} of ${s.describe.name}`);
      const at = { frame: fr, element: el.name, origin };
      const lookup = f.type === 'reference';
      const converts = kind !== undefined && !OF_ITS_OWN_TYPE.has(kind) && (lookup || fieldApexType(f) === 'String');
      if (converts && lookup && !updatesTriggering && el.kind !== 'recordCreates') throw flowGap(fr, el.name, `${kind} for the lookup ${f.name} in Update Records`);
      if (!converts) writeSavedField(at, s, f, read(fr));
      else if (!updatesTriggering) writeSavedField(at, s, f, null);
      else if (fr.record && sobjectOf(fr.record) === s) writeSavedField(at, s, f, readText(fr));
      else throw flowGap(fr, el.name, `${kind} for the text field ${f.name} in an after-save update of $Record`);
    }
  };
}
