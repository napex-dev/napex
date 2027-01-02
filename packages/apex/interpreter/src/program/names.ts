// What a name or a dotted name denotes from a place in the source: a member, a class, a native type or an SObject. Working it out runs no Apex.

import type * as A from '@napex/apex-parser';
import type { Build, CodeFrame } from './scope.ts';
import type { NativeClass } from './registry.ts';
import { NotImplementedError, type SObjectDescribe, type Value } from '@napex/apex-model';
import { Program } from './program.ts';
import { type UserClass, isStatic, labelKey, qualifiedName, writtenLabel } from '@napex/apex-type-checker';
import { lineage, lookupClass, sobjectType } from './classes.ts';

export type Member =
  | { readonly kind: 'local'; readonly type: A.TypeRef; readonly locals: Value[]; readonly slot: number }
  | { readonly kind: 'constant'; readonly type: A.TypeRef; readonly cls: UserClass; readonly index: number }
  | { readonly kind: 'static'; readonly type: A.TypeRef; readonly cls: UserClass; readonly decl: A.FieldDecl | A.PropertyDecl; readonly raw: boolean }
  | { readonly kind: 'instance'; readonly type: A.TypeRef; readonly member: InstanceMember; readonly raw: boolean };

const instanceOf = (member: InstanceMember, raw = false): Member => ({ kind: 'instance', type: member.decl.type, member, raw });

const staticOf = (cls: UserClass, decl: A.FieldDecl | A.PropertyDecl, raw = false): Member => ({ kind: 'static', type: decl.type, cls, decl, raw });

export function staticMember(cls: UserClass, name: string): Member | undefined {
  const key = name.toLowerCase();
  if (cls.decl.typeKind === 'enum') {
    const index = cls.decl.enumConstants.findIndex((c) => c.name.toLowerCase() === key);
    if (index >= 0) return { kind: 'constant', type: { name: cls.name, args: [], loc: cls.decl.loc }, cls, index };
  }
  const field = cls.fields.get(key);
  if (field && isStatic(field)) return staticOf(cls, field);
  const prop = cls.properties.get(key);
  return prop && isStatic(prop) ? staticOf(cls, prop) : undefined;
}

export function memberNamed(program: Program, b: Build, owner: UserClass | undefined, name: string, script: CodeFrame | undefined): Member | undefined {
  if (!owner) return b.scriptMethod ? scriptVariable(script, name) : undefined;
  const key = name.toLowerCase();
  if (b.accessor === key) {
    const prop = owner.properties.get(key)!;
    return b.instance ? instanceOf({ owner, decl: prop }, true) : staticOf(owner, prop, true);
  }
  if (b.instance) {
    for (const s of lineage(program, owner)) {
      const field = s.fields.get(key);
      const prop = s.properties.get(key);
      if (field && !isStatic(field)) return instanceOf({ owner: s, decl: field });
      if (prop && !isStatic(prop)) return instanceOf({ owner: s, decl: prop });
      const found = staticMember(s, name);
      if (found) return found;
    }
  }
  for (let c: UserClass | undefined = owner; c; c = c.outer) {
    for (const s of lineage(program, c)) {
      if (!b.instance && s !== c && program.natives.findClass(name)) continue;
      const found = staticMember(s, name);
      if (found) return found;
    }
  }
  return undefined;
}

function scriptVariable(script: CodeFrame | undefined, name: string): Member | undefined {
  const local = script?.b.names.lookup(name);
  if (!script || !local || script.f.locals[local.slot] === undefined) return undefined;
  return { kind: 'local', type: local.type, locals: script.f.locals, slot: local.slot };
}

export interface InstanceMember {
  owner: UserClass;
  decl: A.FieldDecl | A.PropertyDecl;
}

export function instanceMember(program: Program, cls: UserClass, key: string): InstanceMember | undefined {
  for (const owner of lineage(program, cls)) {
    const field = owner.fields.get(key);
    if (field && !isStatic(field)) return { owner, decl: field };
    const prop = owner.properties.get(key);
    if (prop && !isStatic(prop)) return { owner, decl: prop };
  }
  return undefined;
}

export const storageKey = (m: InstanceMember, of: string): string => (of === m.owner.name ? m.decl.name : `${m.owner.decl.name}.${m.decl.name}`);

function isValueName(program: Program, b: Build, owner: UserClass | undefined, e: A.Expr, script: CodeFrame | undefined): boolean {
  while (e.kind === 'Dot') e = e.target;
  return e.kind === 'Name' && (!!b.names.lookup(e.name) || !!memberNamed(program, b, owner, e.name, script));
}

function shadowedByStatic(program: Program, b: Build, owner: UserClass | undefined, e: A.Expr, script: CodeFrame | undefined): boolean {
  if (e.kind !== 'Dot' || e.safe) return false;
  const left = qualifiedName(e.target);
  const outer = left && !isValueName(program, b, owner, e.target, script) ? lookupClass(program, left, owner) : undefined;
  return !!outer && !!staticMember(outer, e.name);
}

export type Left = { value: true } | { cls: UserClass } | { sobject: SObjectDescribe } | { native: NativeClass };

export function leftOfDot(program: Program, b: Build, owner: UserClass | undefined, dot: A.DotExpr, script: CodeFrame | undefined): Left {
  const e = dot.target;
  if (e.kind === 'Name') {
    if (isValueName(program, b, owner, e, script)) return { value: true };
    const cls = lookupClass(program, e.name, owner);
    if (cls) return { cls };
    const sobject = sobjectType(program, e.name);
    if (sobject) return { sobject };
    const native = program.natives.findClass(e.name);
    if (native) return { native };
    throw new NotImplementedError(program.natives.isNamespace(e.name) ? `type ${e.name}.${dot.name}` : `variable or type '${e.name}'`, e.loc);
  }
  const qualified = e.kind === 'Dot' && !e.safe ? qualifiedName(e) : null;
  if (qualified && !isValueName(program, b, owner, e, script)) {
    const cls = lookupClass(program, qualified, owner);
    if (cls && !shadowedByStatic(program, b, owner, e, script)) return { cls };
    const native = program.natives.findClass(qualified);
    if (native) return { native };
    const sobject = /^schema\.[^.]+$/i.test(qualified) ? sobjectType(program, qualified) : undefined;
    if (sobject) return { sobject };
  }
  return { value: true };
}

export type CallTarget = { value: true } | { cls: UserClass } | { native: NativeClass; name: string } | { unknown: string };

export function targetOfCall(program: Program, b: Build, owner: UserClass | undefined, e: A.Expr, script: CodeFrame | undefined): CallTarget {
  const qualified = qualifiedName(e);
  if (qualified && !isValueName(program, b, owner, e, script)) {
    const cls = lookupClass(program, qualified, owner);
    if (cls && !shadowedByStatic(program, b, owner, e, script)) return { cls };
    const beside = e.kind === 'Name' && sobjectType(program, qualified) ? program.natives.findClass(`System.${qualified}`) : undefined;
    const native = program.natives.findClass(qualified) ?? beside;
    if (native) return { native, name: qualified };
    if (e.kind === 'Name') return { unknown: qualified };
    if (/^schema\.[^.]+$/i.test(qualified) && sobjectType(program, qualified)) return { unknown: qualified.replace(/^schema\./i, '') };
  }
  return { value: true };
}

export function labelValue(program: Program, b: Build, owner: UserClass | undefined, e: A.DotExpr, script: CodeFrame | undefined): { value: Value } | undefined {
  const name = writtenLabel(program.labels, qualifiedName(e));
  if (!name || isValueName(program, b, owner, e, script) || lookupClass(program, 'Label', owner)) return undefined;
  if (!program.labels) throw new NotImplementedError(`custom label '${name}' (the project has no labels source)`, e.loc, 'project-data');
  const text = program.labels.get(labelKey(program.labels, name, owner));
  if (text === undefined && /^site\./i.test(name)) throw new NotImplementedError(`platform label 'Label.${name}' (no recording of its value)`, e.loc);
  return { value: text === undefined ? null : { t: 'String', v: text } };
}
