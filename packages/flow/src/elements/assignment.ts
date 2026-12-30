// Flow runner: the Assignment element, which writes values to variables, to fields of a record variable and to fields of `$Record`.

import { childText, childrenNamed, type FlowElement } from '@napex/schema';
import type { Build, Element, Frame, Read } from '../running/compiled.ts';
import { flowGap } from '../running/gap.ts';
import { compileCalculation } from '../resources/calculation.ts';
import { compileValue, compileWrite } from '../resources/references.ts';

type Item = (fr: Frame) => void;

const ASSIGNED_INTO_NOTHING = new Set(['double', 'currency', 'int']);

function compileItem(b: Build, element: string, operator: string, target: string, value: Read): Item {
  if (operator === 'Add' || operator === 'Subtract') return compileCalculation(b, element, target, operator, value);
  if (operator !== 'Assign') return (fr) => { throw flowGap(fr, element, `assignment operator ${operator}`); };
  const write = compileWrite(b, element, target, ASSIGNED_INTO_NOTHING);
  return (fr) => write(fr, value(fr));
}

export function compileAssignment(b: Build, el: FlowElement): Element {
  const items = childrenNamed(el.node, 'assignmentItems').map((item) =>
    compileItem(b, el.name, childText(item, 'operator') ?? '', childText(item, 'assignToReference') ?? '', compileValue(b, el.name, item.children.find((c) => c.name === 'value'))),
  );
  const next = b.link(el.node);
  return {
    name: el.name,
    run(fr) {
      for (const item of items) item(fr);
      return next();
    },
  };
}
