// Which fields make up a compound address or person name, read off Salesforce's documented field names since the schema does not say.
import type { FieldSchema, SObjectSchema } from '@napex/schema';
import type { Json } from '../shapes.ts';
import { fieldOf, gap, type Ui } from '../context.ts';
import { unrecorded } from '../unrecorded.ts';

const ADDRESS = ['Street', 'City', 'State', 'StateCode', 'PostalCode', 'Country', 'CountryCode', 'Latitude', 'Longitude', 'GeocodeAccuracy'];
const NAME = ['Salutation', 'FirstName', 'MiddleName', 'LastName', 'Suffix', 'InformalName'];

export interface Part {
  of: string;
  component: string;
}

const CUSTOM_PART = /__(?:Street|City|State|StateCode|PostalCode|Country|CountryCode|Latitude|Longitude|GeocodeAccuracy)__s$/i;

const isCustomAddress = (field: FieldSchema): boolean => field.type === 'address' && field.name.endsWith('__c');

const customAddressGap = (d: SObjectSchema, field: FieldSchema): string => `the custom address field ${d.name}.${field.name}, whose parts the schema does not hold`;

export function customAddressEntries(d: SObjectSchema, fields: readonly FieldSchema[]): { [name: string]: Json } {
  return Object.fromEntries(fields.filter(isCustomAddress).flatMap((field) => [field.name, ...ADDRESS.map((part) => `${field.name.slice(0, -'__c'.length)}__${part}__s`)].map((name) => [name, unrecorded(customAddressGap(d, field))])));
}

export function refuseCustomAddress(ui: Ui, d: SObjectSchema, name: string): void {
  const field = fieldOf(d, name.replace(CUSTOM_PART, '__c'));
  if (field && isCustomAddress(field)) gap(ui, customAddressGap(d, field));
}

export function compoundParts(d: SObjectSchema): Map<string, Part> {
  const out = new Map<string, Part>();
  const add = (of: FieldSchema, component: string, name: string) => {
    const field = fieldOf(d, name);
    if (field && field !== of) out.set(field.name, { of: of.name, component });
  };
  for (const field of d.fields) {
    if (field.type === 'address' && field.name.endsWith('Address')) {
      const prefix = field.name.slice(0, -'Address'.length);
      for (const part of ADDRESS) add(field, part, prefix + part);
    } else if (field.type === 'location' && field.name.endsWith('__c')) {
      const prefix = field.name.slice(0, -'__c'.length);
      for (const part of ['Latitude', 'Longitude']) add(field, part, `${prefix}__${part}__s`);
    } else if (field.nameField && field.name === 'Name' && !field.createable && fieldOf(d, 'FirstName') && fieldOf(d, 'LastName')) {
      for (const part of NAME) add(field, part, part);
    }
  }
  return out;
}

export function constituentsOf(d: SObjectSchema, name: string): string[] {
  const field = fieldOf(d, name);
  if (!field) return [name];
  const parts = [...compoundParts(d)].filter(([, part]) => part.of === field.name).map(([n]) => n);
  return !parts.length ? [field.name] : field.type === 'address' || field.type === 'location' ? parts : [field.name, ...parts];
}
