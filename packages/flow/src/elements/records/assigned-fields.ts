// Flow runner: the fields a Create or Update Records element assigns (`inputAssignments`), each with the reader of its value and where that value comes from. A number or a date written in a Create Records element for a text field leaves the field empty (flow question P_Create of #183).

import { childText, childrenNamed, type FlowElement } from '@napex/schema';
import { fieldApexType, findField, type SObjectState } from '@napex/apex-model';
import type { Build, Frame } from '../../running/compiled.ts';
import { flowGap } from '../../running/gap.ts';
import { originOf } from '../../resources/converted-text.ts';
import { writeSavedField } from '../../resources/field-write.ts';
import { compileValue } from '../../resources/references.ts';

const LEFT_EMPTY = new Set(['numberValue', 'dateValue']);
const OF_ITS_OWN_TYPE = new Set(['stringValue', 'elementReference']);

export type AssignFields = (fr: Frame, s: SObjectState) => void;

export function compileAssignedFields(b: Build, el: FlowElement): AssignFields {
  const fields = childrenNamed(el.node, 'inputAssignments').map((a) => {
    const value = a.children.find((c) => c.name === 'value');
    return { field: childText(a, 'field') ?? '', kind: value?.children[0]?.name, read: compileValue(b, el.name, value), origin: originOf(b, value) };
  });
  return (fr, s) => {
    for (const { field, kind, read, origin } of fields) {
      const f = findField(s.describe, field);
      if (!f) throw flowGap(fr, el.name, `field ${field} of ${s.describe.name}`);
      const converts = kind !== undefined && !OF_ITS_OWN_TYPE.has(kind) && fieldApexType(f) === 'String';
      const leftEmpty = converts && el.kind === 'recordCreates' && LEFT_EMPTY.has(kind);
      if (converts && !leftEmpty) throw flowGap(fr, el.name, `${kind} for the text field ${f.name}`);
      writeSavedField({ frame: fr, element: el.name, origin }, s, f, leftEmpty ? null : read(fr));
    }
  };
}
