// Which fields make up a compound address or person name: the schema does not say, so it is read off Salesforce's documented field names.
// https://developer.salesforce.com/docs/atlas.en-us.object_reference.meta/object_reference/compound_fields.htm

import type { FieldSchema, SObjectSchema } from '@napex/mirror';
import { fieldOf } from './context.ts';

const ADDRESS = ['Street', 'City', 'State', 'StateCode', 'PostalCode', 'Country', 'CountryCode', 'Latitude', 'Longitude', 'GeocodeAccuracy'];
const NAME = ['Salutation', 'FirstName', 'MiddleName', 'LastName', 'Suffix', 'InformalName'];

export interface Part {
  /** The compound field the constituent belongs to. */
  of: string;
  /** Its part of the value: `City`, `FirstName`. */
  component: string;
}

/** The constituents of the object's compound fields, by field name. */
export function compoundParts(d: SObjectSchema): Map<string, Part> {
  const out = new Map<string, Part>();
  const add = (of: FieldSchema, component: string, name: string) => {
    const field = fieldOf(d, name);
    if (field && field !== of) out.set(field.name, { of: of.name, component });
  };
  for (const field of d.fields) {
    // A custom address field's parts are named differently, and the schema does not hold them.
    if (field.type === 'address' && field.name.endsWith('Address')) {
      const prefix = field.name.slice(0, -'Address'.length);
      for (const part of ADDRESS) add(field, part, prefix + part);
    } else if (field.nameField && field.name === 'Name' && !field.createable && fieldOf(d, 'FirstName') && fieldOf(d, 'LastName')) {
      for (const part of NAME) add(field, part, part);
    }
  }
  return out;
}

/** A field, or the constituents of a compound one. */
export function constituentsOf(d: SObjectSchema, name: string): string[] {
  const field = fieldOf(d, name);
  if (!field) return [name];
  const parts = [...compoundParts(d)].filter(([, part]) => part.of === field.name).map(([n]) => n);
  // A person's `Name` has a value of its own too; an address has only its parts.
  return !parts.length ? [field.name] : field.type === 'address' ? parts : [field.name, ...parts];
}
