// What one UI API request reads through: the transaction, the user's access as it is now, and the names a component writes.

import { NotImplementedError, findField, type FieldDescribe, type NativeContext, type SObjectDescribe } from '@napex/plugin-api';
import type { SObjectSchema, FieldSchema } from '@napex/mirror';
import { accessView, type AccessView } from '@napex/stdlib';
import type { Json } from '../live-org.ts';
import type { Layouts } from './layouts.ts';

export type Args = { [name: string]: Json };

export interface Ui {
  ctx: NativeContext;
  /** The user's object and field access, read once for the request. */
  access: AccessView;
  layouts: Layouts;
  warn(message: string): void;
}

export function uiContext(ctx: NativeContext, layouts: Layouts, warn: (message: string) => void): Ui {
  return { ctx, access: accessView(ctx), layouts, warn };
}

export const gap = (ui: Ui, what: string): never => {
  throw new NotImplementedError(what, ui.ctx.loc);
};

/** `Account`, or a schema token `{objectApiName}`. */
export function objectName(ui: Ui, given: Json | undefined): string {
  if (typeof given === 'string') return given;
  if (given && typeof given === 'object' && !Array.isArray(given) && typeof given.objectApiName === 'string') return given.objectApiName;
  return gap(ui, `what the UI API does with ${JSON.stringify(given)} as an object`);
}

/** `Account.Name`, or a schema token `{objectApiName, fieldApiName}`: the object, and the path from it. */
export function fieldName(ui: Ui, given: Json): { object: string; path: string[] } {
  let text: string | undefined;
  if (typeof given === 'string') text = given;
  else if (given && typeof given === 'object' && !Array.isArray(given) && typeof given.fieldApiName === 'string') text = `${given.objectApiName}.${given.fieldApiName}`;
  const [object, ...path] = text?.split('.') ?? [];
  if (!object || !path.length) return gap(ui, `what the UI API does with ${JSON.stringify(given)} as a field`);
  return { object, path };
}

/** The describe of an object, or undefined for one the org does not have. */
export function describeOf(ui: Ui, name: string): SObjectSchema | undefined {
  const found = ui.ctx.sobject(name) as SObjectSchema | undefined;
  if (found?.missingFromStandard) gap(ui, `the fields of ${found.name}, which the schema lacks`);
  return found;
}

export const fieldOf = (d: SObjectDescribe, name: string): FieldSchema | undefined => findField(d, name) as FieldSchema | undefined;

export const canRead = (ui: Ui, d: SObjectDescribe): boolean => ui.access.canObject(d, 'read');

/** The user's own access, as a describe gives it: an administrator is held to custom field permissions too. */
export const canSee = (ui: Ui, d: SObjectDescribe, f: FieldDescribe): boolean => f.name === 'Id' || ui.access.canField(d, f, 'read', true);

export const canSet = (ui: Ui, d: SObjectDescribe, f: FieldDescribe): boolean => ui.access.canField(d, f, 'edit', true);

/** The field's label in the user's language, as the describe gives it. */
export function labelOf(ui: Ui, d: SObjectDescribe, f: FieldDescribe): string {
  const language = ui.ctx.user().language;
  return (language && d.translations?.[language]?.fields?.[f.name]) || f.label || f.name;
}

/** A custom object's text Name: an insert may leave it out (the Id stands in), the forms ask for it. */
export const isTextName = (d: SObjectDescribe, f: FieldDescribe & { nameField?: boolean; type: string; createable?: boolean }): boolean => d.name.endsWith('__c') && !!f.nameField && f.type === 'string' && !!f.createable;

export const nameFields = (d: SObjectDescribe): string[] =>d.fields.filter((f) => f.nameField).map((f) => f.name);
