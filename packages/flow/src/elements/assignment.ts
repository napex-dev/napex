// Flow runner: the Assignment element, which writes values to variables, to fields of a record variable and to fields of `$Record`.

import { childText, childrenNamed, type FlowElement, type XmlNode } from '@napex/schema';
import { dateValue, datetimeValue, ref, sobjectOf, type Value } from '@napex/apex-model';
import { parseIsoDate, parseIsoDatetime } from '@napex/apex-values';
import type { Build, Element, Frame, Origin, Read } from '../running/compiled.ts';
import { flowGap } from '../running/gap.ts';
import { compileCalculation } from '../resources/calculation.ts';
import { withCopy } from '../resources/collections.ts';
import { originOf } from '../resources/converted-text.ts';
import { compileValue, compileWrite } from '../resources/references.ts';

type Item = (fr: Frame) => void;

const ASSIGNED_INTO_NOTHING = new Set(['double', 'currency', 'int', 'string', 'date']);

function compileAssigned(b: Build, element: string, node: XmlNode | undefined): Read {
  const lit = node?.children[0];
  const days = lit?.name === 'dateValue' ? parseIsoDate(lit.text) : undefined;
  const ms = lit?.name === 'dateTimeValue' ? parseIsoDatetime(lit.text) : undefined;
  if (days === undefined && ms === undefined) return compileValue(b, element, node);
  const v = days === undefined ? datetimeValue(ms!) : dateValue(days);
  return () => v;
}

const ownCopy = (v: Value): Value => (v?.t === 'Ref' && sobjectOf(v.v) ? ref(withCopy(v.v)) : v);

function compileItem(b: Build, element: string, operator: string, target: string, value: Read, origin: Origin | undefined): Item {
  if (operator === 'Add' || operator === 'Subtract') return compileCalculation(b, element, target, operator, value, origin);
  if (operator !== 'Assign') return (fr) => { throw flowGap(fr, element, `assignment operator ${operator}`); };
  const write = compileWrite(b, element, target, ASSIGNED_INTO_NOTHING);
  return (fr) => write(fr, ownCopy(value(fr)), origin);
}

export function compileAssignment(b: Build, el: FlowElement): Element {
  const items = childrenNamed(el.node, 'assignmentItems').map((item) => {
    const value = item.children.find((c) => c.name === 'value');
    return compileItem(b, el.name, childText(item, 'operator') ?? '', childText(item, 'assignToReference') ?? '', compileAssigned(b, el.name, value), originOf(b, value));
  });
  const next = b.link(el.node);
  return {
    name: el.name,
    run(fr) {
      for (const item of items) item(fr);
      return next();
    },
  };
}
