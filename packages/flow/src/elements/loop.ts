// Flow runner: the Loop element, which goes through the items of a collection one at a time, in the order asked for (case dml/171). A record variable it names for the item gets back after the last one what it held before, or the record the last write to its fields made (flow questions of #250).

import { childText, childrenNamed, type FlowElement } from '@napex/schema';
import { feature, integer } from '@napex/apex-model';
import { itemsOf } from '../resources/collections.ts';
import type { Build, Element } from '../running/compiled.ts';
import { gapElement } from '../running/gap.ts';
import { variableNamed } from '../resources/flow-reference.ts';
import { compileRead } from '../resources/references.ts';

const ASSIGNING = ['assignmentItems', 'outputAssignments', 'outputParameters'];

function assignsWhole(b: Build, name: string): boolean {
  const lower = name.toLowerCase();
  return [...b.def.elements.values()].some((el) => [childText(el.node, 'outputReference'), ...ASSIGNING.flatMap((tag) => childrenNamed(el.node, tag).map((item) => childText(item, 'assignToReference')))].some((to) => to?.toLowerCase() === lower));
}

export function compileLoop(b: Build, el: FlowElement): Element {
  const named = childText(el.node, 'assignNextValueToReference');
  const handed = named === undefined ? undefined : variableNamed(b.def, named);
  if (named !== undefined && (!handed?.objectType || handed.isCollection)) return gapElement(b, el.name, feature`Loop with assignNextValueToReference of anything but a record variable`);
  if (named !== undefined && assignsWhole(b, named)) return gapElement(b, el.name, feature`Loop with assignNextValueToReference to ${named}, which the flow also assigns as a whole`);
  const variable = handed && b.slotOf(handed.name);
  const own = b.slotOf(`$own:${el.name}`);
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
      if (variable !== undefined && (at === 0 || fr.slots[variable] !== fr.slots[item])) fr.slots[own] = fr.slots[variable]!;
      if (at >= items.length) {
        if (variable !== undefined) fr.slots[variable] = fr.slots[own]!;
        fr.slots[position] = null;
        fr.slots[item] = null;
        return done();
      }
      fr.slots[position] = integer(at + 1);
      fr.slots[item] = items[descending ? items.length - 1 - at : at]!;
      if (variable !== undefined) fr.slots[variable] = fr.slots[item]!;
      return next();
    },
  };
}
