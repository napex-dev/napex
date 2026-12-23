// Interpreter: exceptions — the Apex object of a raised error, the catch clause that takes it, and what `throw` raises.

import type * as A from '@napex/parser';
import { ApexException, NotImplementedError, toApexString, type ApexObject, type Value } from '@napex/plugin-api';
import type { UserClass } from '@napex/types';
import { isUncatchable, typeOf, type Interpreter } from '../interpreter.ts';
import { callMethod } from './calls.ts';
import { nativeContext } from './context.ts';
import { isInstance, resolveType } from './typing.ts';

/** The first catch clause whose type the exception is an instance of, by its place in the list, with the exception's object. */
export function catchClause(rt: Interpreter, s: A.TryStmt, err: ApexException, owner: UserClass | undefined): { at: number; obj: ApexObject } | undefined {
  if (isUncatchable(err) || !s.catches.length) return undefined;
  const obj = exceptionObject(rt, err);
  const at = s.catches.findIndex((clause) => isInstance(rt, obj, resolveType(rt, clause.type, owner)));
  return at < 0 ? undefined : { at, obj };
}

/** The Apex object of an exception, created through its class's `raised` hook if native code raised it. */
export function exceptionObject(rt: Interpreter, err: ApexException): ApexObject {
  if (err.object) return err.object;
  const native = rt.natives.findClass(err.type);
  const raised = rt.natives.lineage(native).find((c) => c.raised)?.raised;
  if (!native || !raised) throw new NotImplementedError(`catching ${err.type}`, err.loc ?? rt.here);
  const obj: ApexObject = { type: { name: native.name, args: [] }, fields: new Map() };
  raised(nativeContext(rt, err.loc ?? rt.here, rt.raisedStacks.get(err)), obj, err);
  err.object = obj;
  return obj;
}

/**
 * `throw value`: the error carries the object, and the line is where the
 * object was constructed (cases exceptions/010, 027, 031, 033).
 */
export function throwValue(rt: Interpreter, v: Value, loc: A.Loc): ApexException | NotImplementedError {
  if (v === null) return new NotImplementedError('throw null', loc);
  if (v.t !== 'Ref' || !isInstance(rt, v.v, { native: rt.natives.findClass('Exception')! })) {
    return new NotImplementedError(`throw of a ${typeOf(v)}`, loc);
  }
  const text = (x: Value) => (x === null ? 'null' : toApexString(x));
  const line = callMethod(rt, v, 'getLineNumber', [], loc);
  const err = new ApexException(
    text(callMethod(rt, v, 'getTypeName', [], loc)),
    text(callMethod(rt, v, 'getMessage', [], loc)),
    line?.t === 'Integer' ? { file: loc.file, line: line.v, col: 0 } : null,
  );
  err.object = v.v;
  return err;
}
