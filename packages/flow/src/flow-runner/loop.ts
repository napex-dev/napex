// Flow runner: the Loop element, which goes through the items of a collection one at a time, in the order asked for (case dml/171).

import { childText, type FlowElement } from '@napex/mirror';
import { integer } from '@napex/plugin-api';
import { itemsOf } from './collections.ts';
import type { Build } from './compile.ts';
import type { Element } from './compiled.ts';
import { compileRead } from './references.ts';

/**
 * The item is the loop's own automatic variable, named like the element. The position is a slot of the frame, null before the first
 * item and again after the last, so a loop entered again starts over.
 */
export function compileLoop(b: Build, el: FlowElement): Element {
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
