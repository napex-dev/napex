// Flow runner: the Assignment element, which writes values to variables, to fields of a record variable and to fields of `$Record`.

import { childText, childrenNamed, type FlowElement, type XmlNode } from '@napex/schema';
import { ref, sobjectOf, type Value } from '@napex/apex-model';
import type { Build, Element, Frame } from '../running/compiled.ts';
import { compileCalculation } from '../resources/calculation.ts';
import { withCopy } from '../resources/collections.ts';
import { originOf } from '../resources/converted-text.ts';
import { compileCount, compileRecordAdd, emptyWhenUnset, recordCollection } from '../resources/record-collections.ts';
import { compileTextConstant, compileWrite, compileWrittenValue } from '../resources/references.ts';

type Item = (fr: Frame) => void;

const ASSIGNED_INTO_NOTHING = new Set(['double', 'currency', 'int', 'string', 'date']);
const USER_ID_INTO_NOTHING = new Set([...ASSIGNED_INTO_NOTHING, 'reference']);

const ownCopy = (v: Value): Value => (v?.t === 'Ref' && sobjectOf(v.v) ? ref(withCopy(v.v)) : v);

function compileItem(b: Build, element: string, operator: string, target: string, node: XmlNode | undefined): Item {
  const constant = operator === 'Assign' && target.includes('.') ? compileTextConstant(b, node) : undefined;
  const value = constant ?? compileWrittenValue(b, element, node);
  const origin = originOf(b, node);
  if ((operator === 'Add' || operator === 'AddAtStart') && recordCollection(b, target)) return compileRecordAdd(b, element, target, operator, value, node);
  if (operator === 'AssignCount') return compileCount(b, element, target, value, node);
  if (operator === 'Add' || operator === 'Subtract') return compileCalculation(b, element, target, operator, value, origin);
  if (operator !== 'Assign') return b.gap(element, `assignment operator ${operator}`);
  const userId = node && childText(node, 'elementReference')?.toLowerCase() === '$user.id';
  const write = compileWrite(b, element, target, userId ? USER_ID_INTO_NOTHING : ASSIGNED_INTO_NOTHING);
  const given = emptyWhenUnset(b, target, value, node);
  return (fr) => write(fr, ownCopy(given(fr)), origin);
}

export function compileAssignment(b: Build, el: FlowElement): Element {
  const items = childrenNamed(el.node, 'assignmentItems').map((item) => {
    const value = item.children.find((c) => c.name === 'value');
    return compileItem(b, el.name, childText(item, 'operator') ?? '', childText(item, 'assignToReference') ?? '', value);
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
