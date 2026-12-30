// Flow runner: finding an element or a constant of a flow by its name in any case, and which elements store the records they found.

import { childText, childrenNamed, type FlowElement, type XmlNode } from '@napex/schema';
import type { Build } from '../running/compiled.ts';

export function elementNamed(b: Build, name: string): FlowElement | undefined {
  const lower = name.toLowerCase();
  return [...b.def.elements.values()].find((e) => e.name.toLowerCase() === lower);
}

export const storesFound = (el: FlowElement): boolean => el.kind === 'recordLookups' && childText(el.node, 'storeOutputAutomatically') === 'true';

export const storesFirstRecord = (el: FlowElement): boolean => storesFound(el) && childText(el.node, 'getFirstRecordOnly') === 'true';

export function constantNamed(b: Build, name: string, dataType: string): XmlNode | undefined {
  const lower = name.toLowerCase();
  return childrenNamed(b.def.node, 'constants').find((c) => childText(c, 'name')?.toLowerCase() === lower && childText(c, 'dataType') === dataType);
}
