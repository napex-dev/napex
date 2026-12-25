// What one UI API request reads through: the transaction, the user's access as it is now, and the names a component writes.

import { NotImplementedError, findField, type ApexObject, type GapKind, type FieldDescribe, type NativeContext, type SObjectDescribe, type Value } from '@napex/apex-model';
import type { Transaction } from '@napex/apex-interpreter';
import type { SObjectSchema, FieldSchema, XmlNode } from '@napex/schema';
import { orgRun, querierOf } from '@napex/apex-classes/apex-host';
import { accessView, type AccessView } from '@napex/org/access';
import { countedQuery } from '@napex/org/querying';
import type { Json } from './shapes.ts';

export type Args = { [name: string]: Json };

export interface Layouts {
  apiVersion: string;
  fieldsOf(ui: Ui, d: SObjectSchema, layoutType: string, recordTypeId: string | undefined): string[][];
  pageLayout(ui: Ui, d: SObjectSchema, recordTypeId: string | undefined): XmlNode;
  tabMotif(object: string): string | undefined;
}

export interface Ui {
  ctx: NativeContext;
  access: AccessView;
  rows(soql: string, binds: Map<string, Value>): ApexObject[];
  layouts: Layouts;
  warn(message: string): void;
}

export function uiContext(tx: Transaction, layouts: Layouts, warn: (message: string) => void): Ui {
  const { ctx } = tx;
  const rows: Ui['rows'] = (soql, binds) => countedQuery(orgRun(ctx), querierOf(ctx), tx.parseQuery(soql, binds));
  return { ctx, access: accessView(orgRun(ctx), ctx), rows, layouts, warn };
}

export const gap = (ui: Ui, what: string, kind?: GapKind): never => {
  throw new NotImplementedError(what, ui.ctx.loc, kind);
};

export function objectName(ui: Ui, given: Json | undefined): string {
  if (typeof given === 'string') return given;
  if (given && typeof given === 'object' && !Array.isArray(given) && typeof given.objectApiName === 'string') return given.objectApiName;
  return gap(ui, `what the UI API does with ${JSON.stringify(given)} as an object`);
}

export function fieldName(ui: Ui, given: Json): { object: string; path: string[] } {
  let text: string | undefined;
  if (typeof given === 'string') text = given;
  else if (given && typeof given === 'object' && !Array.isArray(given) && typeof given.fieldApiName === 'string') text = `${given.objectApiName}.${given.fieldApiName}`;
  const [object, ...path] = text?.split('.') ?? [];
  if (!object || !path.length) return gap(ui, `what the UI API does with ${JSON.stringify(given)} as a field`);
  return { object, path };
}

export const describeOf = (ui: Ui, name: string): SObjectSchema | undefined => ui.ctx.sobject(name) as SObjectSchema | undefined;

export const fieldOf = (d: SObjectDescribe, name: string): FieldSchema | undefined => findField(d, name) as FieldSchema | undefined;

export const canRead = (ui: Ui, d: SObjectDescribe): boolean => ui.access.canObject(d, 'read');

export const canSee = (ui: Ui, d: SObjectDescribe, f: FieldDescribe): boolean => f.name === 'Id' || ui.access.canField(d, f, 'read', true);

export function labelOf(ui: Ui, d: SObjectDescribe, f: FieldDescribe): string {
  const language = ui.ctx.user().language;
  return (language && d.translations?.[language]?.fields?.[f.name]) || f.label || f.name;
}

export const isTextName = (d: SObjectDescribe, f: FieldDescribe & { nameField?: boolean; type: string; createable?: boolean }): boolean => d.name.endsWith('__c') && !!f.nameField && f.type === 'string' && !!f.createable;

export const nameFields = (d: SObjectDescribe): string[] =>d.fields.filter((f) => f.nameField).map((f) => f.name);
