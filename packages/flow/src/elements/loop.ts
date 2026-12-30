// Flow runner: the Loop element, which goes through the items of a collection one at a time, in the order asked for (case dml/171).

import { childText, hasChild, type FlowElement } from '@napex/schema';
import { integer } from '@napex/apex-model';
import { itemsOf } from '../resources/collections.ts';
import type { Build, Element } from '../running/compiled.ts';
import { gapElement } from '../running/gap.ts';
import { compileRead } from '../resources/references.ts';

export function compileLoop(b: Build, el: FlowElement): Element {
  if (hasChild(el.node, 'assignNextValueToReference')) return gapElement(b, el.name, 'Loop with assignNextValueToReference');
  const collection = compileRead(b, el.name, childText(el.node, 'collectionReference') ?? '');
  const descending = childText(el.node, 'iterationOrder') === 'Desc';
  const item = b.slotOf(el.name);
  const position = b.slotOf(`$position:${el.name}`);
  const next = b.link(el.node, 'nextValueConnector');
  const done = b.link(el.node, 'noMoreValuesConnector');
  return {
    name: el.name,
    run(fr) {
      const held = fr.slots[position];
      const at = held?.t === 'Integer' ? held.v : 0;
      const items = itemsOf(collection(fr));
      if (at >= items.length) {
        fr.slots[position] = null;
        fr.slots[item] = null;
        return done();
      }
      fr.slots[position] = integer(at + 1);
      fr.slots[item] = items[descending ? items.length - 1 - at : at]!;
      return next();
    },
  };
}
