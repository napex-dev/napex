// A number field's value has the field's decimal places (cases dml/150, 151, 153): 5 saved to a Number(18, 2) field is 5.00, in a trigger's records and when read back.

import { Decimal, decimal, findField, type SObjectDescribe, type Slot } from '@napex/plugin-api';

const NUMBER = new Set(['double', 'currency', 'percent']);

/** Gives each whole number or shorter decimal in a number field with decimal places those places, in place. A value with more places is left as it is: what the org does with it is not recorded. */
export function padToScale(d: SObjectDescribe, fields: Map<string, Slot>): void {
  for (const [key, slot] of fields) {
    const v = slot.value;
    if (v === null || (v.t !== 'Decimal' && v.t !== 'Integer' && v.t !== 'Long')) continue;
    const f = findField(d, slot.name);
    // A geolocation's latitude and longitude keep the places they were given (case sobjects/113).
    if (!f?.scale || !NUMBER.has(f.type) || /(Latitude|Longitude)(__s)?$/.test(f.name)) continue;
    const value = v.t === 'Decimal' ? v.v : Decimal.fromInt(v.v);
    if (value.scale >= f.scale) continue;
    fields.set(key, { ...slot, value: decimal(new Decimal(value.unscaled * 10n ** BigInt(f.scale - value.scale), f.scale)) });
  }
}
