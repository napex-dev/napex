// Flow runner: the Assignment element, which writes values to variables, to fields of a record variable and to fields of `$Record`.

import { childText, childrenNamed, type FlowElement } from '@napex/schema';
import { ref, sobjectOf, type Value } from '@napex/apex-model';
import type { Build, Element, Frame, Origin, Read } from '../running/compiled.ts';
import { flowGap } from '../running/gap.ts';
import { compileCalculation } from '../resources/calculation.ts';
import { withCopy } from '../resources/collections.ts';
import { originOf } from '../resources/converted-text.ts';
import { compileTextConstant, compileWrite, compileWrittenValue } from '../resources/references.ts';

type Item = (fr: Frame) => void;

const ASSIGNED_INTO_NOTHING = new Set(['double', 'currency', 'int', 'string', 'date']);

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
    const operator = childText(item, 'operator') ?? '';
    const target = childText(item, 'assignToReference') ?? '';
    const constant = operator === 'Assign' && target.includes('.') ? compileTextConstant(b, value) : undefined;
    return compileItem(b, el.name, operator, target, constant ?? compileWrittenValue(b, el.name, value), originOf(b, value));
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
