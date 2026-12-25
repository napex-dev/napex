// Interpreter: stub objects — Test.createStub's validation, and routing a stub's method calls to its StubProvider.

import type { Run } from '../run/run.ts';
import type * as A from '@napex/apex-parser';
import { ApexException, ref, type ApexObject, type ApexType, type Value } from '@napex/apex-model';
import { isStatic } from '@napex/apex-type-checker';
import { PRIMITIVE_NAMES } from '../program/type-names.ts';
import { lookupClass, asUserObject, sobjectType } from '../program/classes.ts';

interface StubState {
  stub: { provider: Value };
}

export function stubProviderOf(obj: ApexObject): Value | undefined {
  return (obj.native as StubState | undefined)?.stub?.provider;
}

export function stubCopy(obj: ApexObject, copyOf: (v: Value) => Value): StubState | undefined {
  const provider = stubProviderOf(obj);
  return provider === undefined ? undefined : { stub: { provider: copyOf(provider) } };
}

export function stubString(obj: ApexObject, str: (v: Value) => string): string | undefined {
  const provider = stubProviderOf(obj);
  return provider === undefined ? undefined : `${obj.type.name}__sfdc_ApexStub:[stubProvider=${str(provider)}]`;
}

export const typeError = (message: string) => {
  const err = new ApexException('System.TypeException', message);
  err.systemCode = true;
  return err;
};

export function createStub(rt: Run, type: ApexType | null, provider: Value): Value {
  if (type === null) throw new ApexException('System.NullPointerException', 'Attempt to de-reference a null object');
  if (!rt.test) throw typeError('Test.createStub() can only be called from test methods');
  rt.markStubbing();
  if (provider === null) throw new ApexException('System.NullPointerException', 'stubProvider cannot be null');
  const cls = type.args.length ? undefined : lookupClass(rt.program, type.name, undefined);
  if (!cls) {
    const native = rt.program.natives.findClass(type.name);
    if (native && !type.args.length && native.name.toLowerCase() === 'exception') return null;
    const plain = PRIMITIVE_NAMES[type.name.toLowerCase()] || ['list', 'set', 'map', 'object', 'date', 'datetime', 'time', 'blob'].includes(type.name.toLowerCase()) || sobjectType(rt.program, type.name);
    if (native && !plain) throw typeError('Test.createStub() can only be called with classes in the current namespace');
    throw typeError('Test.createStub() can only be invoked on user defined types.');
  }
  if (cls.outer) throw typeError('Test.createStub() cannot be called with inner Apex classes');
  const ctors = cls.decl.constructors;
  if (ctors.length && ctors.every((c) => c.modifiers.includes('private'))) throw typeError('Classes with only private constructors cannot be mocked.');
  return ref(asUserObject(rt.program, cls, { type: { name: cls.name, args: [] }, fields: new Map(), native: { stub: { provider } } satisfies StubState }));
}

export const stubbed = (m: A.MethodDecl): boolean => !isStatic(m);

export function stubTrace(rt: Run, err: ApexException, trace: string): string {
  return (rt.stubbing || err.externalEntry) && !err.systemCode && trace ? `External entry point\n${trace}` : trace;
}
