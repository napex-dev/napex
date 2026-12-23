// Interpreter: names — what a name or a dotted name denotes from a place in the source: a member, a class, a native type or an SObject. Working it out runs no Apex.

import type * as A from '@napex/parser';
import { NotImplementedError, ref, sobjectTypeValue, sobjectFieldValue, findField, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { isStatic, labelKey, qualifiedName, type UserClass } from '@napex/types';
import type { NativeClass } from '../registry.ts';
import type { Frame, Interpreter } from '../interpreter.ts';
import type { Build } from './compiled.ts';
import { nativeContext } from './context.ts';
import { enumValues, statics } from './objects.ts';
import { readProperty, writeProperty } from './properties.ts';
import { lineage, lookupClass, sobjectType } from './typing.ts';

/** A member an unqualified or class-qualified name reaches, readable and writable from a frame of the code that names it. */
export interface Access {
  type: A.TypeRef;
  read(rt: Interpreter, f: Frame): Value;
  write(rt: Interpreter, f: Frame, v: Value): void;
  /** On a static member: runs its class's static initialization, as reaching the member does before the value to assign is evaluated. */
  prepare?(rt: Interpreter): void;
}

/** The type of a member of a value: an instance field or property of a source class. */
export interface InstanceMember {
  owner: UserClass;
  decl: A.FieldDecl | A.PropertyDecl;
}

/** An instance field or property declared by `cls` or its nearest superclass that has one of the lowercase name. */
export function instanceMember(rt: Interpreter, cls: UserClass, key: string): InstanceMember | undefined {
  for (const owner of lineage(rt, cls)) {
    const field = owner.fields.get(key);
    if (field && !isStatic(field)) return { owner, decl: field };
    const prop = owner.properties.get(key);
    if (prop && !isStatic(prop)) return { owner, decl: prop };
  }
  return undefined;
}

/** The storage key of a member in objects of the class named `of` (`fieldKey` in interpreter.ts). */
export const storageKey = (m: InstanceMember, of: string): string => (of === m.owner.name ? m.decl.name : `${m.owner.decl.name}.${m.decl.name}`);

/** `raw`: a property's storage, as its own accessors see it. */
function instanceAccess(m: InstanceMember, raw = false): Access {
  const { owner, decl } = m;
  const own = decl.name;
  const inherited = `${owner.decl.name}.${decl.name}`;
  if (!raw && decl.kind === 'Property' && (decl.getter?.body !== null || decl.setter?.body !== null)) {
    return { type: decl.type, read: (rt, f) => readProperty(rt, decl, owner, f.self), write: (rt, f, v) => writeProperty(rt, decl, owner, f.self, v) };
  }
  const storage: Access = {
    type: decl.type,
    read: (_, f) => f.self!.fields.get(f.self!.type.name === owner.name ? own : inherited) ?? null,
    write: (_, f, v) => void f.self!.fields.set(f.self!.type.name === owner.name ? own : inherited, v),
  };
  return !raw && decl.kind === 'Property' ? countingProperty(storage, decl) : storage;
}

/** An auto property's storage, reached past `readProperty`: a coverage run still counts the property as hit. */
const countingProperty =(access: Access, prop: A.PropertyDecl): Access => ({
  ...access,
  read: (rt, f) => (rt.hits?.property(prop), access.read(rt, f)),
  write: (rt, f, v) => (rt.hits?.property(prop), access.write(rt, f, v)),
});

/** The instance field or property of the lowercase name in the class's objects. */
export function instanceFieldAccess(rt: Interpreter, cls: UserClass, key: string): Access | undefined {
  const m = instanceMember(rt, cls, key);
  return m && instanceAccess(m);
}

const storageAccess = (cls: UserClass, name: string, type: A.TypeRef): Access => ({
  type,
  read: (rt) => statics(rt, cls).get(name) ?? null,
  write: (rt, _, v) => void statics(rt, cls).set(name, v),
  prepare: (rt) => void statics(rt, cls),
});

/** A static member of exactly this class: static fields are not reachable through a subclass name (case inherit/028). */
export function staticAccess(cls: UserClass, name: string): Access | undefined {
  const key = name.toLowerCase();
  if (cls.decl.typeKind === 'enum') {
    const i = cls.decl.enumConstants.findIndex((c) => c.name.toLowerCase() === key);
    if (i >= 0) return { type: { name: cls.name, args: [], loc: cls.decl.loc }, read: (rt) => ref(enumValues(rt, cls)[i]!), write: () => {} };
  }
  const field = cls.fields.get(key);
  if (field && isStatic(field)) return storageAccess(cls, field.name, field.type);
  const prop = cls.properties.get(key);
  if (!prop || !isStatic(prop)) return undefined;
  if (prop.getter?.body === null && prop.setter?.body === null) return countingProperty(storageAccess(cls, prop.name, prop.type), prop);
  return {
    type: prop.type,
    read: (rt) => readProperty(rt, prop, cls, undefined),
    write: (rt, _, v) => writeProperty(rt, prop, cls, undefined, v),
    prepare: (rt) => void statics(rt, cls),
  };
}

/** An unqualified name that is no local: a field or property of this class or an enclosing one. */
export function memberAccess(rt: Interpreter, b: Build, owner: UserClass | undefined, name: string): Access | undefined {
  if (!owner) return b.scriptMethod ? scriptVariable(rt, name) : undefined;
  const key = name.toLowerCase();
  if (b.accessor === key) {
    const prop = owner.properties.get(key)!;
    return b.instance ? instanceAccess({ owner, decl: prop }, true) : storageAccess(owner, prop.name, prop.type);
  }
  if (b.instance) {
    // The nearest class that declares the name decides, whether the member is an instance or a static one: a subclass's static hides the inherited instance field (case inherit/058).
    for (const s of lineage(rt, owner)) {
      const field = s.fields.get(key);
      const prop = s.properties.get(key);
      if (field && !isStatic(field)) return instanceAccess({ owner: s, decl: field });
      if (prop && !isStatic(prop)) return instanceAccess({ owner: s, decl: prop });
      const found = staticAccess(s, name);
      if (found) return found;
    }
  }
  for (let c: UserClass | undefined = owner; c; c = c.outer) {
    for (const s of lineage(rt, c)) {
      // In static code an inherited static member yields to a system class of the same name (inherit/046).
      if (!b.instance && s !== c && rt.natives.findClass(name)) continue;
      const found = staticAccess(s, name);
      if (found) return found;
    }
  }
  return undefined;
}

/** A script's own variable, as its methods see it: once its declaration has run (case dml/092). */
function scriptVariable(rt: Interpreter, name: string): Access | undefined {
  const { script } = rt;
  const local = script?.b.names.lookup(name);
  if (!script || !local || script.f.locals[local.slot] === undefined) return undefined;
  const { locals } = script.f;
  return { type: local.type, read: () => locals[local.slot]!, write: (_, __, v) => void (locals[local.slot] = v) };
}

/** Whether the leftmost name of a dotted chain is a variable or field (not a type). */
export function isValueName(rt: Interpreter, b: Build, owner: UserClass | undefined, e: A.Expr): boolean {
  while (e.kind === 'Dot') e = e.target;
  return e.kind === 'Name' && (!!b.names.lookup(e.name) || !!memberAccess(rt, b, owner, e.name));
}

/** Whether `Outer.name` is a static field or property of the class `Outer`, which hides an inner type of that name. */
function shadowedByStatic(rt: Interpreter, b: Build, owner: UserClass | undefined, e: A.Expr): boolean {
  if (e.kind !== 'Dot' || e.safe) return false;
  const left = qualifiedName(e.target);
  const outer = left && !isValueName(rt, b, owner, e.target) ? lookupClass(rt, left, owner) : undefined;
  return !!outer && !!staticAccess(outer, e.name);
}

/** What the left side of a dot denotes. `value`: it is evaluated. */
export type Left = { value: true } | { cls: UserClass } | { sobject: SObjectDescribe } | { native: NativeClass };

/** The left side of a dot that reads a member. Locals and fields shadow class names, as in Apex. */
export function leftOfDot(rt: Interpreter, b: Build, owner: UserClass | undefined, e: A.Expr): Left {
  if (e.kind === 'Name') {
    if (isValueName(rt, b, owner, e)) return { value: true };
    const cls = lookupClass(rt, e.name, owner);
    if (cls) return { cls };
    const sobject = sobjectType(rt, e.name);
    if (sobject) return { sobject };
    const native = rt.natives.findClass(e.name);
    if (native) return { native };
    throw new NotImplementedError(`variable or type '${e.name}'`, e.loc);
  }
  const qualified = e.kind === 'Dot' && !e.safe ? qualifiedName(e) : null;
  if (qualified && !isValueName(rt, b, owner, e)) {
    const cls = lookupClass(rt, qualified, owner);
    // A static field or property shadows an inner type of the same name: `SOQL.Filter.with(...)`.
    if (cls && !shadowedByStatic(rt, b, owner, e)) return { cls };
    const native = rt.natives.findClass(qualified);
    if (native) return { native };
    // `Schema.Account`.
    const sobject = /^schema\.[^.]+$/i.test(qualified) ? sobjectType(rt, qualified) : undefined;
    if (sobject) return { sobject };
  }
  return { value: true };
}

/** What a method is called on. `unknown`: a name that is no class, such as an SObject's. */
export type CallTarget = { value: true } | { cls: UserClass } | { native: NativeClass; name: string } | { unknown: string };

export function targetOfCall(rt: Interpreter, b: Build, owner: UserClass | undefined, e: A.Expr): CallTarget {
  const qualified = qualifiedName(e);
  if (qualified && !isValueName(rt, b, owner, e)) {
    const cls = lookupClass(rt, qualified, owner);
    if (cls && !shadowedByStatic(rt, b, owner, e)) return { cls };
    const native = rt.natives.findClass(qualified);
    if (native) return { native, name: qualified };
    if (e.kind === 'Name') return { unknown: qualified };
    // `Schema.Account.getSObjectType()`: the object's own name, as `Schema.Account` is.
    if (/^schema\.[^.]+$/i.test(qualified) && sobjectType(rt, qualified)) return { unknown: qualified.replace(/^schema\./i, '') };
  }
  return { value: true };
}

function hasNamespace(labels: ReadonlyMap<string, string> | undefined, key: string): boolean {
  const prefix = key.slice(0, key.indexOf('.') + 1).toLowerCase();
  for (const k of labels?.keys() ?? []) if (k.startsWith(prefix)) return true;
  return false;
}

const LABEL = /^(?:system\.)?label\.(site\.[^.]+|[^.]+(?:\.[^.]+)?)$/i;

/** The value of `Label.X`, `Label.ns.X` or `System.Label.X`, from the project's labels. Undefined if `e` is not a label reference. */
export function labelValue(rt: Interpreter, b: Build, owner: UserClass | undefined, e: A.DotExpr): { value: Value } | undefined {
  const name = LABEL.exec(qualifiedName(e) ?? '')?.[1];
  if (!name || isValueName(rt, b, owner, e) || lookupClass(rt, 'Label', owner)) return undefined;
  // `Label.ns.X` is a package's label only when the project has labels of the namespace; else `.X` is a member of the label.
  if (name.includes('.') && !/^site\./i.test(name) && !hasNamespace(rt.labels, name)) return undefined;
  if (!rt.labels) throw new NotImplementedError(`custom label '${name}' (the project has no labels source)`, e.loc);
  // The checker rejects unknown labels; an unchecked run reads null.
  const text = rt.labels.get(labelKey(rt.labels, name, owner));
  if (text === undefined && /^site\./i.test(name)) throw new NotImplementedError(`platform label 'Label.${name}' (no recording of its value)`, e.loc);
  return { value: text === undefined ? null : { t: 'String', v: text } };
}

/** `Account.Name`, `Account.SObjectType`, `Schema.Contact.fields`: a member of an SObject type. */
export function sobjectTypeMember(rt: Interpreter, sobject: SObjectDescribe, name: string, loc: A.Loc): { type: string; value: Value } {
  const key = name.toLowerCase();
  // `Account.Name`: the field's token (case describe/003).
  const field = key === 'sobjecttype' ? undefined : findField(sobject, name);
  if (field) return { type: 'Schema.SObjectField', value: sobjectFieldValue(sobject.name, field.name) };
  // `Schema.Contact.fields`: the type's fields, as `SObjectType.Contact.fields` (case describe/123).
  const fields = key === 'fields' ? rt.natives.findClass('SObjectType')?.staticLookup?.(nativeContext(rt, loc), `${sobject.name}.fields`) : undefined;
  if (fields) return fields;
  if (key !== 'sobjecttype') throw new NotImplementedError(`static member '${sobject.name}.${name}'`, loc);
  return { type: 'Schema.SObjectType', value: sobjectTypeValue(sobject.name) };
}
