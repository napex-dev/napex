// Flow runner: what `{!Make}` is for a Create Records element that stores its output automatically: the Id of the record it made, empty until it has run, and a checkbox once it took its fault path, which no read accepts (flow questions of #182). A platform event holds no Id, and no answer says what a read of it gives.

import { childText, type FlowElement } from '@napex/schema';
import { feature, ApexException, type Value } from '@napex/apex-model';
import type { Build, Frame, Read } from '../running/compiled.ts';
import { flowGap } from '../running/gap.ts';
import { elementNamed } from './names.ts';

export const NOT_CREATED: Value = { t: 'Boolean', v: false };

export const storesCreatedId = (el: FlowElement): boolean =>
  el.kind === 'recordCreates' && childText(el.node, 'storeOutputAutomatically') === 'true' && childText(el.node, 'inputReference') === undefined;

export const publishesEvent = (el: FlowElement): boolean => /__e$/i.test(childText(el.node, 'object') ?? '');

function creatorNamed(b: Build, name: string): FlowElement | undefined {
  const el = elementNamed(b, name);
  return el && storesCreatedId(el) ? el : undefined;
}

export function compileCreatedId(b: Build, element: string, name: string): Read | undefined {
  const creator = creatorNamed(b, name);
  if (!creator) return undefined;
  if (publishesEvent(creator)) return b.gap(element, feature`the record that ${creator.name} published as a platform event`);
  const slot = b.slotOf(creator.name);
  return (fr) => {
    const held = fr.slots[slot]!;
    if (held !== NOT_CREATED) return held;
    if (fr.record) throw flowGap(fr, element, `the record that ${creator.name} failed to create, in a flow that runs for a record`);
    throw new ApexException('System.FlowException', 'Value of class java.lang.Boolean is not a ValueType: STRING');
  };
}

export function compileFailedCreatorName(b: Build, names: readonly string[]): (fr: Frame) => string | undefined {
  const creators = names.flatMap((name) => creatorNamed(b, name) ?? []).map(({ name }) => ({ name, slot: b.slotOf(name) }));
  return (fr) => creators.find(({ slot }) => fr.slots[slot] === NOT_CREATED)?.name;
}
