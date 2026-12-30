// Flow runner: the Assignment element, which writes values to variables and to fields of `$Record`.

import { childText, childrenNamed, type FlowElement } from '@napex/schema';
import { string } from '@napex/apex-model';
import type { Build, Element, Read, Write } from '../running/compiled.ts';
import { flowGap } from '../running/gap.ts';
import { itemsOf, kindOf } from '../resources/collections.ts';
import { sum } from '../resources/number-text.ts';
import { compileRead, compileValue, compileWrite } from '../resources/references.ts';

const ITEMS = { String: 'String', Date: 'Date', DateTime: 'Datetime', Boolean: 'Boolean' } as const;
const ADDED: Readonly<Record<string, readonly string[]>> = { String: ['String', 'null'], Date: ['Date', 'null'], DateTime: ['Datetime', 'null'], Boolean: ['null'] };

function added(b: Build, element: string, target: string, more: Read): Read {
  const current = compileRead(b, element, target);
  const variable = [...b.def.variables.values()].find((v) => v.name.toLowerCase() === target.toLowerCase());
  const text = variable?.dataType === 'String';
  const collection = variable?.isCollection === true;
  const addsNumbers = variable?.dataType === 'Number' && !collection && !variable.isOutput;
  return (fr) => {
    const [before, after] = [current(fr), more(fr)];
    const unbuilt = () => flowGap(fr, element, `assignment operator Add of a ${kindOf(after)} to ${collection ? `a ${variable!.dataType} collection` : `a ${before?.t ?? 'null'}`}`);
    if (addsNumbers) {
      const total = sum(before, after, variable.scale);
      if (total) return total;
    }
    if (collection) {
      if (!ADDED[variable!.dataType]?.includes(kindOf(after))) throw unbuilt();
      return fr.host.scalarList(ITEMS[variable!.dataType as keyof typeof ITEMS], [...itemsOf(before), after]);
    }
    if (after?.t !== 'String' && !(text && after === null)) throw unbuilt();
    if (before !== null && before.t !== 'String') throw unbuilt();
    return string((before?.v ?? '') + (after?.t === 'String' ? after.v : ''));
  };
}

export function compileAssignment(b: Build, el: FlowElement): Element {
  const items: { write: Write; read: Read }[] = [];
  for (const item of childrenNamed(el.node, 'assignmentItems')) {
    const operator = childText(item, 'operator') ?? '';
    const target = childText(item, 'assignToReference') ?? '';
    const read = compileValue(b, el.name, item.children.find((c) => c.name === 'value'));
    if (operator === 'Assign') items.push({ write: compileWrite(b, el.name, target), read });
    else if (operator === 'Add') items.push({ write: compileWrite(b, el.name, target), read: added(b, el.name, target, read) });
    else items.push({ write: (fr) => { throw flowGap(fr, el.name, `assignment operator ${operator}`); }, read: () => null });
  }
  const next = b.link(el.node);
  return {
    name: el.name,
    run(fr) {
      for (const { write, read } of items) write(fr, read(fr));
      return next();
    },
  };
}
