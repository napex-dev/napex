// Order of execution, saved text: the org trims the spaces around a text field's value and saves what is left as null when nothing is (cases dml/250, 251).

import { findField, type ApexObject, type SObjectDescribe } from '@napex/plugin-api';
import { sobject } from './rows.ts';

/**
 * Trims the text fields of a trigger copy, before any automation sees it: a value of only spaces, or '', becomes null, on every object including
 * custom settings and ContentVersion.Title. Only the describe's `string` type is recorded (Name, Text, Title); other text types keep their value.
 * The caller's own record is not changed (case dml/251).
 */
export function trimText(d: SObjectDescribe, copy: ApexObject): void {
  const fields = sobject(copy).fields;
  for (const [key, slot] of fields) {
    const v = slot.value;
    if (v?.t !== 'String') continue;
    // Text fields and text areas, long ones too (cases dml/250, 251, 340).
    const type = findField(d, key)?.type;
    if (type !== 'string' && type !== 'textarea') continue;
    const trimmed = v.v.trim();
    if (trimmed === v.v && trimmed !== '') continue;
    fields.set(key, { ...slot, value: trimmed === '' ? null : { ...v, v: trimmed } });
  }
}
