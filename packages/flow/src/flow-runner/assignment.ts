// Flow runner: the Assignment element, which writes values to variables and to fields of `$Record`.

import { childText, childrenNamed, type FlowElement } from '@napex/mirror';
import type { Build } from './compile.ts';
import type { Element } from './compiled.ts';
import { flowGap } from './gap.ts';
import { compileValue, compileWrite, type Read, type Write } from './references.ts';

/** Only the Assign operator is built. Add, Subtract and the collection operators raise their gap when the item runs. */
export function compileAssignment(b: Build, el: FlowElement): Element {
  const items: { write: Write; read: Read }[] = [];
  for (const item of childrenNamed(el.node, 'assignmentItems')) {
    const operator = childText(item, 'operator') ?? '';
    const target = childText(item, 'assignToReference') ?? '';
    if (operator !== 'Assign') {
      items.push({ write: (fr) => { throw flowGap(fr, el.name, `assignment operator ${operator}`); }, read: () => null });
      continue;
    }
    items.push({ write: compileWrite(b, el.name, target), read: compileValue(b, el.name, item.children.find((c) => c.name === 'value')) });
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
