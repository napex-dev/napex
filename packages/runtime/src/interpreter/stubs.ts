// Interpreter: stub objects — Test.createStub's validation, and routing a stub's method calls to its StubProvider.

import type * as A from '@napex/parser';
import { ApexException, ref, string, typeValue, type ApexObject, type ApexType, type SourceLoc, type Value } from '@napex/plugin-api';
import { isStatic, type UserClass } from '@napex/types';
import { Interpreter, PRIMITIVES, formatTypeTight } from '../interpreter.ts';
import { widenCast, numericTag, isNumber } from '../ops.ts';
import { callMethod } from './calls.ts';
import { newNative } from './objects.ts';
import { apexType, conforms, lookupClass, asUserObject, sobjectType } from './typing.ts';

/** What a stub object carries in `native`. */
interface StubState {
  stub: { provider: Value };
}

/** The StubProvider of a stub object, or undefined for any other object. */
export function stubProviderOf(obj: ApexObject): Value | undefined {
  return (obj.native as StubState | undefined)?.stub?.provider;
}

/** A job's copy of a stub: a stub whose provider is a copy of the provider (case tests/Tst_StubInJob). undefined for any other object. */
export function stubCopy(obj: ApexObject, copyOf: (v: Value) => Value): StubState | undefined {
  const provider = stubProviderOf(obj);
  return provider === undefined ? undefined : { stub: { provider: copyOf(provider) } };
}

/** How the org prints a stub (case tests/Tst_StubCalls objectMethods). */
export function stubString(obj: ApexObject, str: (v: Value) => string): string | undefined {
  const provider = stubProviderOf(obj);
  return provider === undefined ? undefined : `${obj.type.name}__sfdc_ApexStub:[stubProvider=${str(provider)}]`;
}

/** Raised in platform code: an uncaught one's stack trace starts with "(System Code)" (case tests/Tst_StubCallable). */
const typeError = (message: string) => {
  const err = new ApexException('System.TypeException', message);
  err.systemCode = true;
  return err;
};

/**
 * `Test.createStub(type, provider)`: an object of the user class or interface
 * whose methods call the provider. The org's refusals are in cases
 * tests/Tst_StubRefusals; null if the type is `Exception` itself.
 */
export function createStub(rt: Interpreter, type: ApexType | null, provider: Value): Value {
  if (type === null) throw new ApexException('System.NullPointerException', 'Attempt to de-reference a null object');
  if (!rt.test) throw typeError('Test.createStub() can only be called from test methods');
  rt.stubbing = true;
  if (provider === null) throw new ApexException('System.NullPointerException', 'stubProvider cannot be null');
  const cls = type.args.length ? undefined : lookupClass(rt, type.name, undefined);
  if (!cls) {
    const native = rt.natives.findClass(type.name);
    if (native && !type.args.length && native.name.toLowerCase() === 'exception') return null;
    // Primitives, collections, Object and SObjects are "not user defined"; other platform types are "not in the current namespace".
    const plain = PRIMITIVES[type.name.toLowerCase()] || ['list', 'set', 'map', 'object', 'date', 'datetime', 'time', 'blob'].includes(type.name.toLowerCase()) || sobjectType(rt, type.name);
    if (native && !plain) throw typeError('Test.createStub() can only be called with classes in the current namespace');
    throw typeError('Test.createStub() can only be invoked on user defined types.');
  }
  if (cls.outer) throw typeError('Test.createStub() cannot be called with inner Apex classes');
  const ctors = cls.decl.constructors;
  if (ctors.length && ctors.every((c) => c.modifiers.includes('private'))) throw typeError('Classes with only private constructors cannot be mocked.');
  return ref(asUserObject(rt, cls, { type: { name: cls.name, args: [] }, fields: new Map(), native: { stub: { provider } } satisfies StubState }));
}

/**
 * A call of an instance method on a stub: the provider's handleMethodCall
 * gets the stub, the method's name, return type, parameter types and names and
 * the arguments; its result is converted to the return type. undefined if the
 * class has no such method (the call goes the ordinary way).
 */
export function callStub(rt: Interpreter, self: ApexObject, found: { m: A.MethodDecl; owner: UserClass }, args: Value[], loc: SourceLoc): Value {
  const { m, owner } = found;
  const provider = stubProviderOf(self)!;
  const typeOfRef = (t: A.TypeRef): ApexType => ({ name: lookupClass(rt, t.name, owner)?.name ?? t.name, args: t.args.map(typeOfRef) });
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

/** A provider's result as the method's return type: the same rules as a cast. */
function returned(rt: Interpreter, v: Value, t: A.TypeRef, owner: UserClass): Value {
  if (v === null) return null;
  const to = numericTag(t.name);
  if (conforms(rt, v, t, owner)) return to && isNumber(v) ? widenCast(v, to) : v;
  throw typeError(`Invalid conversion from runtime type ${v.t === 'Ref' ? formatTypeTight(v.v.type) : v.t} to ${formatTypeTight(apexType(rt, t, owner))}`);
}

/** Whether a method of a stub's class is the stub's to answer: any instance method. */
export const stubbed = (m: A.MethodDecl): boolean => !isStatic(m);

/**
 * For Assert.fail or once Test.createStub ran in the test, the org puts
 * "External entry point" first (tests/Tst_UserDefaults, tests/Tst_StubCalls), unless the
 * exception came from platform code itself ("(System Code)").
 */
export function stubTrace(rt: Interpreter, err: ApexException, trace: string): string {
  return (rt.stubbing || err.externalEntry) && !err.systemCode && trace ? `External entry point\n${trace}` : trace;
}
