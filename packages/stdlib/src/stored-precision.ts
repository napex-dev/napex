// What a stored value keeps of the value saved: a Datetime its whole seconds, a number no trailing zeros beyond its field's places (cases dates/114, numbers/155).

import { Decimal, datetimeValue, decimal, findField, temporalOf, type SObjectDescribe, type Slot, type Value } from '@napex/plugin-api';

/** The value at the precision a stored Datetime has; anything else as it is. */
export function wholeSeconds(v: Value): Value {
  const t = v === null ? undefined : temporalOf(v);
  return t?.kind === 'Datetime' && t.key % 1000 !== 0 ? datetimeValue(Math.floor(t.key / 1000) * 1000) : v;
}

/** Trims each value of a record being stored to what the store keeps, in place. */
export function trimToStored(d: SObjectDescribe, fields: Map<string, Slot>): void {
  for (const [key, slot] of fields) {
    const v = slot.value;
    if (v === null) continue;
    let held = wholeSeconds(v);
    if (v.t === 'Decimal') {
      const places = findField(d, slot.name)?.scale ?? v.v.scale;
      let { unscaled, scale } = v.v;
      while (scale > places && unscaled % 10n === 0n) [unscaled, scale] = [unscaled / 10n, scale - 1];
      if (scale !== v.v.scale) held = decimal(new Decimal(unscaled, scale));
    }
    if (held !== v) fields.set(key, { ...slot, value: held });
  }
}
