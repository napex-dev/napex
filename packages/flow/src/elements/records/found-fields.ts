// Flow runner: the `<outputAssignments>` of a Get Records element, which hand fields of the first record found to variables; without a record the variables keep their values unless the element sets them to null (flow questions of #195).

import { childText, childrenNamed, type FlowElement, type FlowVariable } from '@napex/schema';
import { findField, sobjectOf, type ApexObject, type FieldDescribe, type SObjectDescribe } from '@napex/apex-model';
import type { Build, Frame, Write } from '../../running/compiled.ts';
import { flowGap } from '../../running/gap.ts';
import { compileWrite, flowFieldValue } from '../../resources/references.ts';
import { named } from '../../resources/resources.ts';

const TEXT_FIELDS = ['string', 'textarea', 'picklist', 'phone', 'email', 'url', 'id', 'reference'];
const NUMBER_FIELDS = ['int', 'currency'];

const HELD: Readonly<Record<string, ReadonlySet<string>>> = {
  String: new Set(TEXT_FIELDS),
  Number: new Set(NUMBER_FIELDS),
  Currency: new Set(['currency']),
  Boolean: new Set(['boolean']),
};

interface Handed {
  field: string;
  target: string;
  variable: FlowVariable | undefined;
  write: Write;
}

export interface FoundFields {
  fields: string[];
  check(fr: Frame, object: SObjectDescribe): void;
  hand(fr: Frame, row: ApexObject | undefined): void;
}

export function compileFoundFields(b: Build, el: FlowElement): FoundFields | undefined {
  const handed: Handed[] = childrenNamed(el.node, 'outputAssignments').map((a) => {
    const target = childText(a, 'assignToReference') ?? '';
    return { field: childText(a, 'field') ?? '', target, variable: named(b.def.variables, target), write: compileWrite(b, el.name, target) };
  });
  if (!handed.length) return undefined;

  const fieldOf = (fr: Frame, object: SObjectDescribe, { field, target, variable }: Handed): FieldDescribe => {
    const gap = (what: string) => flowGap(fr, el.name, `Get Records that ${what}`);
    const f = findField(object, field);
    if (!f) throw gap(`hands over ${field}, a field ${object.name} does not have`);
    if (!variable || variable.isCollection) throw gap(`hands a field to ${target}, which is no single variable`);
    if (!HELD[variable.dataType]?.has(f.type)) throw gap(`gives ${f.name}, a ${f.type} field, to the ${variable.dataType} variable ${target}`);
    return f;
  };

  return {
    fields: handed.map((h) => h.field),
    check(fr, object) {
      const taken = new Set<string>();
      for (const h of handed) {
        fieldOf(fr, object, h);
        if (taken.has(h.target.toLowerCase())) throw flowGap(fr, el.name, `Get Records that hands two fields to ${h.target}`);
        taken.add(h.target.toLowerCase());
      }
    },
    hand(fr, row) {
      const s = row && sobjectOf(row)!;
      for (const h of handed) {
        const f = s && findField(s.describe, h.field)!;
        h.write(fr, f ? flowFieldValue(s, f) : null, { from: 'field' });
      }
    },
  };
}
