// Order of execution, saved text: the org trims the spaces around a text field's value and saves what is left as null when nothing is; an email address and a user's name are saved in lower case, an address without its comment and with its domain in ASCII, and an empty lookup of a record a flow inserts as null (flow-answers/265.json, cases dml/250, 251, 914, triggers/073, tests/Tst_Q90Email, Tst_Q90Mail).

import { storedAddress } from '../checks/email-address.ts';
import { findField, type ApexObject, type SObjectDescribe } from '@napex/apex-model';
import { sobject } from './rows.ts';

export function trimText(d: SObjectDescribe, copy: ApexObject, inserted: boolean): void {
  const fields = sobject(copy).fields;
  for (const [key, slot] of fields) {
    const v = slot.value;
    if (v?.t !== 'String') continue;
    const type = findField(d, key)?.type;
    if (inserted && type === 'reference' && v.v === '') fields.set(key, { ...slot, value: null });
    if (type !== 'string' && type !== 'textarea' && type !== 'email' && type !== 'phone' && type !== 'url') continue;
    const lowered = type === 'email' || (d.name === 'User' && key.toLowerCase() === 'username');
    const cased = lowered ? v.v.trim().toLowerCase() : v.v.trim();
    const trimmed = type === 'email' ? storedAddress(cased) : cased;
    if (trimmed === v.v && trimmed !== '') continue;
    fields.set(key, { ...slot, value: trimmed === '' ? null : { ...v, v: trimmed } });
  }
}
