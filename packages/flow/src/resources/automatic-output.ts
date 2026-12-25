// Flow runner: the outputs an Apex action stores under its own name (`storeOutputAutomatically`), which a later `{!Element.output}` reads (case core/042).

import { childText, type FlowElement } from '@napex/schema';
import type { Value } from '@napex/apex-model';
import type { Build, Frame } from '../running/compiled.ts';
import { flowGap } from '../running/gap.ts';

const UNRECORDED = { t: 'String', v: 'unrecorded output' } as const satisfies Value;

export const storesAutomatically = (el: FlowElement): boolean =>
  el.kind === 'actionCalls' && childText(el.node, 'actionType') === 'apex' && childText(el.node, 'storeOutputAutomatically') === 'true';

export function compileAutomaticRead(b: Build, owner: string, output: string): ((fr: Frame) => Value) | undefined {
  const lower = owner.toLowerCase();
  const el = b.existingSlot(lower) === undefined ? [...b.def.elements.values()].find((e) => e.name.toLowerCase() === lower) : undefined;
  if (!el || !storesAutomatically(el)) return undefined;
  const slot = b.outputSlot(owner, output.toLowerCase());
  return (fr) => {
    const v = fr.slots[slot]!;
    if (v === UNRECORDED) throw flowGap(fr, el.name, `reading ${output}, an output the org's recordings do not pin down (not returned by the method, or a record or collection)`);
    return v;
  };
}

export function storeAutomaticOutputs(b: Build, owner: string, fr: Frame, result: ReadonlyMap<string, Value>): void {
  for (const [name, slot] of b.outputSlots(owner)) {
    const key = [...result.keys()].find((k) => k.toLowerCase() === name);
    const v = key === undefined ? UNRECORDED : result.get(key)!;
    fr.slots[slot] = v?.t === 'Ref' ? UNRECORDED : v;
  }
}
