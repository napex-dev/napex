// Checker: unknown names — a name before a dot that no variable has and that is no type, told apart from one the project or the platform may supply.

import type * as A from '@napex/apex-parser';
import { CUSTOM_METADATA_CLASS, CUSTOM_SETTING_CLASS, findChildRelationship, findRelationship, relationshipType, type SObjectDescribe } from '@napex/apex-model';
import type { Checker, Ctx, NativeTypeInfo } from '../checker.ts';
import { qualifiedName } from '../classes/qualified-name.ts';
import { field, sobjectDescribe } from '../database/soql.ts';
import { noteMissingField } from '../references/missing-fields.ts';
import { leftmostIsValue, missingName } from './expressions.ts';

const WRITTEN_AS_TYPE = /^[A-Z]|__[a-z]+$/;
const EVERY_OBJECT = /^(equals|hashcode|tostring)$/;
const SITE_DEFINED = /^(page|label|system\.page|system\.label)(\.|$)/i;
const DESCRIBE_STEPS = /^(fields|fieldsets|sobjecttype)$/i;
const CLASS_LIKE_NAMESPACES = /^(system|schema|database|messaging)$/i;
const TRIGGER_VARIABLES = /^(system\.)?trigger\.(new|old|newmap|oldmap|isexecuting|isinsert|isupdate|isdelete|isundelete|isbefore|isafter|size|operationtype)(\.|$)/i;
const DESCRIBED_OBJECT = /^(?:schema\.)?sobjecttype\.(\w+)/i;

function objectNamedBy(ck: Checker, name: string): SObjectDescribe | undefined {
  return sobjectDescribe(ck, name.replace(/^schema\./i, ''));
}

function isNamespace(ck: Checker, name: string): boolean {
  return !name.includes('.') && !sobjectDescribe(ck, name) && ck.orgTypes?.mayBeType(name) === true && !ck.orgTypes.mayBeType(`${name}.No__such`);
}

function mayBeType(ck: Checker, name: string, ctx: Ctx): boolean {
  if (!ck.orgTypes || SITE_DEFINED.test(name) || TRIGGER_VARIABLES.test(name)) return true;
  const described = DESCRIBED_OBJECT.exec(name)?.[1];
  if (described && sobjectDescribe(ck, described)) return true;
  if (CLASS_LIKE_NAMESPACES.test(name) || ck.table.lookup(name, ctx.owner) || ck.natives.findClass(name) || objectNamedBy(ck, name)) return true;
  if (namesFieldOfOwners(ck, name, ctx) && ck.orgTypes.mayBeType(`${name}.Type.Inner`)) return true;
  const parts = name.split('.');
  for (let n = parts.length - 1; n > 0; n--) {
    const prefix = parts.slice(0, n).join('.');
    const cls = ck.table.lookup(prefix, ctx.owner);
    if (cls) return !!ck.table.foreignBase(cls);
    if (hasStaticValue(ck.natives.findClass(prefix), parts[n]!)) return true;
  }
  if (!ck.orgTypes.mayBeType(name)) return false;
  if (isNamespace(ck, name)) return ck.orgTypes.mayBeType(`System.${name}`);
  const head = parts[0]!;
  if (parts.length === 1) return true;
  const outer = parts.slice(0, 2).join('.');
  if (parts.length > 2 && (!ck.orgTypes.mayBeType(outer) || objectNamedBy(ck, outer))) return false;
  const known = !!ck.natives.findClass(head) || !!sobjectDescribe(ck, head);
  return !known || !ck.orgTypes.mayBeType(`${head}.No__such`);
}

function namesFieldOfOwners(ck: Checker, name: string, ctx: Ctx): boolean {
  const key = name.toLowerCase();
  for (let c = ctx.owner; c; c = c.outer) if (ck.table.lineage(c).some((s) => s.fields.has(key) || s.properties.has(key))) return true;
  return false;
}

function hasStaticValue(native: NativeTypeInfo | undefined, name: string): boolean {
  const key = name.toLowerCase();
  return !!native && (!!native.enumConstants || !!native.properties?.has(key) || !!native.fields?.has(key) || !!native.getters?.has(key));
}

interface FieldPath {
  head: SObjectDescribe;
  steps: string[];
}

function fieldPath(ck: Checker, written: string, ctx: Ctx): FieldPath | undefined {
  const parts = written.split('.');
  const skip = /^schema$/i.test(parts[0]!) ? 1 : 0;
  const name = parts[skip];
  if (!name || (!skip && ck.table.lookup(name, ctx.owner)) || ck.natives.findClass(name)) return undefined;
  const head = sobjectDescribe(ck, name);
  return head && { head, steps: parts.slice(skip + 1) };
}

function brokenAt(ck: Checker, { head, steps }: FieldPath): SObjectDescribe | undefined {
  let at = head;
  for (const [i, step] of steps.entries()) {
    if (at.partial || DESCRIBE_STEPS.test(step)) return undefined;
    const relationship = findRelationship(at, step);
    if (i === steps.length - 1) return field(ck, at, step) || relationship || findChildRelationship(at, step) ? undefined : at;
    if (!relationship) return at;
    const next = relationship.referenceTo?.length === 1 ? sobjectDescribe(ck, relationshipType(relationship)) : undefined;
    if (!next) return undefined;
    at = next;
  }
  return undefined;
}

export function unknownQualifier(ck: Checker, target: A.Expr, ctx: Ctx): void {
  const written = qualifiedName(target);
  if (!written || leftmostIsValue(ck, target, ctx) || mayBeType(ck, written, ctx)) return;
  const path = fieldPath(ck, written, ctx);
  if (path && (path.head.partial || path.steps.some((s) => DESCRIBE_STEPS.test(s)) || (path.steps.length && !brokenAt(ck, path)))) return;
  if (!written.includes('.') && WRITTEN_AS_TYPE.test(written)) ck.missingNames.push({ name: written, loc: target.loc });
  missingName(ck, written, target.loc, ctx);
}

function namespaceAsVariable(ck: Checker, e: A.DotExpr, ctx: Ctx): boolean {
  const { target } = e;
  if (target.kind !== 'Name' || !isNamespace(ck, target.name) || leftmostIsValue(ck, target, ctx) || ck.table.lookup(target.name, ctx.owner)) return false;
  const member = `${target.name}.${e.name}`;
  if (!ck.orgTypes || hasStaticValue(ck.natives.findClass(target.name), e.name) || SITE_DEFINED.test(member)) return false;
  missingName(ck, target.name, target.loc, ctx);
  return true;
}

export function isTrigger(ck: Checker, target: A.Expr, ctx: Ctx): boolean {
  return target.kind === 'Name' && /^trigger$/i.test(target.name) && !leftmostIsValue(ck, target, ctx) && !ck.table.lookup(target.name, ctx.owner);
}

function lacksClassMember(ck: Checker, e: A.DotExpr, ctx: Ctx): boolean {
  const owner = qualifiedName(e.target);
  const cls = owner ? ck.table.lookup(owner, ctx.owner) : undefined;
  if (!cls || ck.table.lookup(`${owner}.${e.name}`, ctx.owner) || ck.natives.findClass(`${owner}.${e.name}`)) return false;
  const key = e.name.toLowerCase();
  return !cls.fields.has(key) && !cls.properties.has(key) && !cls.decl.enumConstants.some((c) => c.name.toLowerCase() === key);
}

export function unknownStore(ck: Checker, e: A.DotExpr, ctx: Ctx): void {
  if (namespaceAsVariable(ck, e, ctx)) return;
  if (!leftmostIsValue(ck, e, ctx) && lacksClassMember(ck, e, ctx)) return missingName(ck, e.name, e.loc, ctx);
  const written = qualifiedName(e);
  const path = written && !leftmostIsValue(ck, e, ctx) ? fieldPath(ck, written, ctx) : undefined;
  if (path?.steps.length === 1 && brokenAt(ck, path)) missingName(ck, e.name, e.loc, ctx);
  else unknownQualifier(ck, e.target, ctx);
}

export function unknownFieldPathStore(ck: Checker, e: A.DotExpr, ctx: Ctx): void {
  const written = qualifiedName(e);
  if (written && fieldPath(ck, written, ctx)) unknownQualifier(ck, e.target, ctx);
}

export function unknownRead(ck: Checker, e: A.DotExpr, ctx: Ctx): void {
  const written = qualifiedName(e);
  if (!written || leftmostIsValue(ck, e, ctx) || namespaceAsVariable(ck, e, ctx)) return;
  if (lacksClassMember(ck, e, ctx)) return missingName(ck, e.name, e.loc, ctx);
  if (isTrigger(ck, e.target, ctx) && !TRIGGER_VARIABLES.test(written)) return missingName(ck, e.name, e.loc, ctx);
  const path = fieldPath(ck, written, ctx);
  if (!path) return unknownQualifier(ck, e.target, ctx);
  const object = brokenAt(ck, path);
  if (!object || ck.natives.findClass(written)) return;
  missingName(ck, e.name, e.loc, ctx);
  noteMissingField(ck, object.name, e.name, e.loc);
}

export function unknownBeforeSafeDot(ck: Checker, e: A.Expr, ctx: Ctx): boolean {
  if (leftmostIsValue(ck, e, ctx)) return false;
  if (e.kind === 'Name') return true;
  if (e.kind !== 'Dot') return false;
  const written = qualifiedName(e);
  if (!written) return false;
  if (ck.table.lookup(written, ctx.owner) || ck.natives.findClass(written)) missingName(ck, e.name, e.loc, ctx);
  else if (!mayBeType(ck, written, ctx)) unknownRead(ck, e, ctx);
  else return false;
  return true;
}

export function lackedStaticOwner(ck: Checker, native: NativeTypeInfo, call: A.CallExpr): string | undefined {
  const platform = ck.orgTypes?.platformMethod?.bind(ck.orgTypes);
  if (!platform || native.enumConstants || native.documentedMethods || sobjectDescribe(ck, native.name)) return undefined;
  const key = call.name.toLowerCase();
  const type = `system.${native.name.toLowerCase()}`;
  if (EVERY_OBJECT.test(key) || native.statics.has(key) || native.instance.has(key) || platform(type, call.name) || ![...native.statics.keys()].some((k) => platform(type, k))) return undefined;
  return CLASS_LIKE_NAMESPACES.test(native.name) ? native.name : `System.${native.name}`;
}

export function objectLacksStatic(ck: Checker, call: A.CallExpr, ctx: Ctx): SObjectDescribe | undefined {
  const written = call.target && qualifiedName(call.target);
  const path = written ? fieldPath(ck, written, ctx) : undefined;
  if (!path || path.steps.length || leftmostIsValue(ck, call.target!, ctx)) return undefined;
  const object = path.head;
  const key = call.name.toLowerCase();
  if (object.partial || key === 'getsobjecttype') return undefined;
  const statics = /__mdt$/i.test(object.name) ? CUSTOM_METADATA_CLASS : object.customSetting ? CUSTOM_SETTING_CLASS : undefined;
  if (statics) return ck.natives.findClass(statics)?.statics.has(key) ? undefined : object;
  return /__\w+$/.test(object.name) ? undefined : object;
}
