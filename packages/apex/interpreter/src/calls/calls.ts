// Interpreter: calls — running a user or native method whose arguments are values, dispatch on a value's class, and the call stack.

import type { Frame, Calling } from '../program/scope.ts';
import type { Run } from '../run/run.ts';
import type * as A from '@napex/apex-parser';
import { NotImplementedError, boolean, defaultObjectString, integer, ref, string, typeNameOf, type ApexObject, type SourceLoc, type Value, type ApexType, typeValue } from '@napex/apex-model';
import { looseEquals, isNumber, numericTag, widenCast } from '../operators/ops.ts';
import { pickOverload } from '../program/registry.ts';
import { isStatic, type UserClass } from '@napex/apex-type-checker';
import { enumConstant, typeOf, type EnumConstant } from '../operators/literals.ts';
import { equals, stringify, hashCode } from '../operators/value-semantics.ts';
import { superOf, nativeBase, classOf, asUserObject, lookupClass } from '../program/classes.ts';
import { chosenMethod, implementation } from '../program/dispatch.ts';
import { findMethod } from '../types/user-overloads.ts';
import { stubProviderOf, stubbed, typeError } from './stubs.ts';
import { apexType, conforms } from '../types/typing.ts';
import { callNative, invoke, nativeMethod, nested } from './frames.ts';
import { formatTypeTight } from '../program/type-names.ts';
import { newNative } from './native-objects.ts';
import { takes } from '../program/accepts.ts';

export function nativeStatic(rt: Run, cls: UserClass, name: string, args: Value[], loc: A.Loc): Value | undefined {
  for (const native of rt.program.natives.lineage(nativeBase(rt.program, cls))) {
    const m = pickOverload(native.statics.get(name.toLowerCase()) ?? [], args, (param, v) => takes(rt.program, param, v));
    if (m) return nested(rt, () => m.impl(rt.context(loc), args) ?? null);
  }
  return undefined;
}

function enumMethod(rt: Run, constant: EnumConstant, self: Exclude<Value, null>, name: string, args: Value[], loc: A.Loc): Value {
  const key = name.toLowerCase();
  if (key === 'name' && !args.length) return string(constant.name);
  if (key === 'tostring' && !args.length) return string(constant.name);
  if (key === 'ordinal' && !args.length) return integer(constant.ordinal);
  if (key === 'equals' && args.length === 1) return boolean(equals(rt, self, args[0]!));
  throw new NotImplementedError(`${typeNameOf(self)}.${name}(${args.map(typeOf).join(', ')})`, loc);
}

function callStub(rt: Run, self: ApexObject, found: { m: A.MethodDecl; owner: UserClass }, args: Value[], loc: SourceLoc): Value {
  const { m, owner } = found;
  const provider = stubProviderOf(self)!;
  const typeOfRef = (t: A.TypeRef): ApexType => ({ name: lookupClass(rt.program, t.name, owner)?.name ?? t.name, args: t.args.map(typeOfRef) });
  const list = (elem: string, items: Value[]): Value => {
    const l = newNative(rt, { name: 'List', args: [{ name: elem, args: [] }] }, [], loc);
    for (const x of items) callMethod(rt, l, 'add', [x], loc);
    return l;
  };
  const interfaceMethod = owner.decl.typeKind === 'interface';
  const result = callMethod(
    rt,
    provider!,
    'handleMethodCall',
    [
      ref(self),
      string(m.name),
      typeValue(m.returnType ? typeOfRef(m.returnType) : { name: 'void', args: [] }),
      list('Type', m.params.map((p) => typeValue(typeOfRef(p.type)))),
      list('String', m.params.map((p, i) => string(interfaceMethod ? `unnamed__${i}` : p.name))),
      list('Object', args),
    ],
    loc,
  );
  return m.returnType ? returned(rt, result, m.returnType, owner) : null;
}

function returned(rt: Run, v: Value, t: A.TypeRef, owner: UserClass): Value {
  if (v === null) return null;
  const to = numericTag(t.name);
  if (conforms(rt.program, v, t, owner)) return to && isNumber(v) ? widenCast(v, to) : v;
  throw typeError(`Invalid conversion from runtime type ${v.t === 'Ref' ? formatTypeTight(v.v.type) : v.t} to ${formatTypeTight(apexType(rt.program, t, owner))}`);
}

export function callSuper(rt: Run, e: A.CallExpr, f: Frame, evaluate: () => Value[], calling: Calling): Value {
  const parent = f.owner && f.self && superOf(rt.program, f.owner);
  if (!parent) throw new NotImplementedError('super call outside a subclass instance method', e.loc);
  const chosen = chosenMethod(rt.program, e);
  const args = evaluate();
  rt.at(e.loc);
  const found = (chosen && implementation(rt.program, parent, chosen)) ?? findMethod(rt.program, parent, e.name, args, calling);
  if (found && !found.m.body) throw new NotImplementedError(`super.${e.name}() on an abstract method`, e.loc);
  if (found) return invoke(rt, found.m, args, found.owner, isStatic(found.m) ? undefined : f.self);
  const self = ref(f.self!);
  if (e.name.toLowerCase() === 'tostring' && !args.length) return string(defaultObjectString(f.self!, (x) => stringify(rt, x)));
  if (e.name.toLowerCase() === 'equals' && args.length === 1) return boolean(looseEquals(self, args[0]!));
  throw new NotImplementedError(`method 'super.${e.name}'`, e.loc);
}

export function callMethod(rt: Run, self: Exclude<Value, null>, name: string, args: Value[], loc: A.Loc, chosen?: A.MethodDecl, calling?: Calling): Value {
  if (self.t === 'Ref') {
    const constant = enumConstant(self.v);
    if (constant) return enumMethod(rt, constant, self, name, args, loc);
    const cls = classOf(rt.program, self.v);
    if (cls) {
      const found = (chosen && implementation(rt.program, cls, chosen)) ?? findMethod(rt.program, cls, name, args, calling);
      if (found && stubbed(found.m) && stubProviderOf(self.v) !== undefined) return callStub(rt, self.v, found, args, loc);
      if (found) return invoke(rt, found.m, args, found.owner, isStatic(found.m) ? undefined : self.v);
      const key = name.toLowerCase();
      if (key === 'equals' && args.length === 1) return boolean(equals(rt, self, args[0]!));
      if (key === 'tostring' && args.length === 0) return string(stringify(rt, self));
      if (key === 'hashcode' && args.length === 0) return integer(hashCode(rt, self));
      if (key === 'clone' && args.length === 0) return ref(asUserObject(rt.program, cls, { type: self.v.type, fields: new Map(self.v.fields), ...(self.v.native === undefined ? {} : { native: self.v.native }) }));
    }
  }
  if (self.t !== 'Ref' && name.toLowerCase() === 'tostring' && args.length === 0) return string(stringify(rt, self));
  const m = nativeMethod(rt, self, name, args, calling);
  if (!m) throw new NotImplementedError(`${typeNameOf(self)}.${name}(${args.map(typeOf).join(', ')})`, loc);
  return callNative(rt, m, self, args, loc);
}
