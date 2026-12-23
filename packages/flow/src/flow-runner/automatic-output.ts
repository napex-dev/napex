// Flow runner: the outputs an Apex action stores under its own name (`storeOutputAutomatically`), which a later `{!Element.output}` reads (case core/042).

import { childText, type FlowElement } from '@napex/mirror';
import type { Value } from '@napex/plugin-api';
import type { Build } from './compile.ts';
import type { Frame } from './compiled.ts';
import { flowGap } from './gap.ts';

/** What a slot holds for an output the method did not return or that is a record or collection: reading it raises the gap, storing it never does. */
const UNRECORDED = { t: 'String', v: 'unrecorded output' } as const satisfies Value;

/** Whether an element is an Apex action that stores its outputs under its own name. */
export const storesAutomatically = (el: FlowElement): boolean =>
  el.kind === 'actionCalls' && childText(el.node, 'actionType') === 'apex' && childText(el.node, 'storeOutputAutomatically') === 'true';

/** A reader for `Element.output` of an automatic action, or undefined when the name is not one. */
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

/** Stores the outputs of one result in the slots the flow's references read. */
export function storeAutomaticOutputs(b: Build, owner: string, fr: Frame, result: ReadonlyMap<string, Value>): void {
  for (const [name, slot] of b.outputSlots(owner)) {
    const key = [...result.keys()].find((k) => k.toLowerCase() === name);
    const v = key === undefined ? UNRECORDED : result.get(key)!;
    fr.slots[slot] = v?.t === 'Ref' ? UNRECORDED : v;
  }
}
