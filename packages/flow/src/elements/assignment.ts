// Flow runner: the Assignment element, which writes values to variables and to fields of `$Record`.

import { childText, childrenNamed, type FlowElement } from '@napex/schema';
import { string } from '@napex/apex-model';
import type { Build, Element, Frame, Read } from '../running/compiled.ts';
import { flowGap } from '../running/gap.ts';
import { itemsOf } from '../resources/collections.ts';
import { compileCalculation } from '../resources/calculation.ts';
import { compileRead, compileValue, compileWrite } from '../resources/references.ts';

function added(b: Build, element: string, target: string, more: Read): Read {
  const current = compileRead(b, element, target);
  const variable = [...b.def.variables.values()].find((v) => v.name.toLowerCase() === target.toLowerCase());
  const text = variable?.dataType === 'String';
  const collection = variable?.isCollection === true;
  return (fr) => {
    const [before, after] = [current(fr), more(fr)];
    const unbuilt = () => flowGap(fr, element, `assignment operator Add of a ${after?.t ?? 'null'} to ${collection ? `a ${variable!.dataType} collection` : `a ${before?.t ?? 'null'}`}`);
    if (after?.t !== 'String' && !(text && after === null)) throw unbuilt();
    if (collection) {
      if (!text) throw unbuilt();
      return fr.host.textList([...itemsOf(before), after]);
    }
    if (before !== null && before.t !== 'String') throw unbuilt();
    return string((before?.v ?? '') + (after?.t === 'String' ? after.v : ''));
  };
}

type Item = (fr: Frame) => void;

function compileItem(b: Build, element: string, operator: string, target: string, value: Read): Item {
  const write = compileWrite(b, element, target);
  if (operator === 'Assign') return (fr) => write(fr, value(fr));
  if (operator !== 'Add' && operator !== 'Subtract') return (fr) => { throw flowGap(fr, element, `assignment operator ${operator}`); };
  const calculated = compileCalculation(b, element, target, operator, value);
  const text = added(b, element, target, value);
  return (fr) => {
    if (calculated(fr)) return;
    if (operator === 'Subtract') throw flowGap(fr, element, `assignment operator Subtract on ${target}`);
    write(fr, text(fr));
  };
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
