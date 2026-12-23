// Interpreter: DML statements and System.runAs.

import type * as A from '@napex/parser';
import {
  ApexException,
  NotImplementedError,
  RUN_AS_STATE,
  SYSTEM_MODE_STATE,
  USER_MODE_STATE,
  boolean,
  findField,
  getField,
  sobjectFieldValue,
  sobjectOf,
  string,
  type RunAsState,
  type Value,
} from '@napex/plugin-api';
import { compileExpr, typeOf, type Interpreter } from '../interpreter.ts';
import { pickOverload } from '../registry.ts';
import { nested } from './calls.ts';
import { block } from './compile-statements.ts';
import { NORMAL, type Build, type Completion, type Run } from './compiled.ts';
import { nativeContext } from './context.ts';
import { after, probeOf } from './probes.ts';

export function runAsStmt(b: Build, s: A.RunAsStmt): Run {
  const user = after(compileExpr(b, s.args[0]!), probeOf(b, s));
  const body = block(b, s.body);
  return (rt, f) => {
    const v = user(rt, f);
    rt.here = s.loc;
    return runAs(rt, v, s.loc, () => body(rt, f));
  };
}

export function dmlStmt(b: Build, s: A.DmlStmt): Run {
  // Coverage: the verb's line runs after the statement's values.
  const hit = probeOf(b, s);
  const records = after(compileExpr(b, s.value), s.others ? undefined : hit);
  const others = s.others && after(compileExpr(b, s.others), hit);
  return (rt, f) => {
    const v = records(rt, f);
    const more = others ? others(rt, f) : null;
    rt.here = s.loc;
    dml(rt, s, v, more);
    return NORMAL;
  };
}

/**
 * `System.runAs(user) { ... }` (cases tests/Tst_RunAs): the block runs as the user, whom the stdlib reads from the run
 * state; the previous user is back when the block ends or throws. Only a test method may use it.
 */
function runAs(rt: Interpreter, user: Value, loc: A.Loc, body: () => Completion): Completion {
  if (!rt.test) throw new ApexException('System.TypeException', 'System.runAs can only be used within a test method: ');
  // Raised by the platform, not by a line of the test: the org reports no line.
  if (user === null) {
    const npe = new ApexException('System.NullPointerException', 'Attempt to de-reference a null object', null);
    rt.raisedStacks.set(npe, []);
    throw npe;
  }
  const record = user.t === 'Ref' ? sobjectOf(user.v) : undefined;
  if (!record || record.describe.name !== 'User') throw new NotImplementedError('System.runAs(Version)', loc);
  const idField = findField(record.describe, 'Id')!;
  // A user not yet saved is inserted, and the record gets its Id (case tests/Tst_RunAs).
  if (getField(record, idField) === null) runStatement(rt, [string('insert'), user], loc);
  const id = getField(record, idField);
  const state = nativeContext(rt, loc).runState(RUN_AS_STATE, (): RunAsState => ({ users: [] }));
  state.users.push(id?.t === 'String' ? id.v : null);
  try {
    return body();
  } finally {
    state.users.pop();
  }
}

/** A DML statement hands its records, and an upsert's field as written, to the one static every statement saves through (docs/explanation/design/data.md). `others`: the records a merge merges. */
function dml(rt: Interpreter, s: A.DmlStmt, records: Value, others: Value): void {
  if (s.op === 'merge') return merge(rt, records, others, s.loc);
  // `as system` runs without the running user's permissions; `as user` is what a statement is (cases tests/Tst_DmlAccess, Tst_FieldAccess).
  const args = [string(s.op), records];
  if (s.field) args.push(fieldToken(rt, s.field, s.loc, records));
  if (s.access !== 'system' && s.access !== 'user') return runStatement(rt, args, s.loc);
  const mode = nativeContext(rt, s.loc).runState(s.access === 'user' ? USER_MODE_STATE : SYSTEM_MODE_STATE, () => ({ depth: 0 }));
  mode.depth++;
  try {
    runStatement(rt, args, s.loc);
  } finally {
    mode.depth--;
  }
}

/** `merge master duplicates;` (case dml/304): Database.merge, all or none. The statement's records and the call's are the same arguments. */
function merge(rt: Interpreter, master: Value, duplicates: Value, loc: A.Loc): void {
  const args = [master, duplicates, boolean(true)];
  const m = pickOverload(rt.natives.findClass('Database')?.statics.get('merge') ?? [], args, rt.accepts);
  if (!m) throw new NotImplementedError(`merge on ${typeOf(master)}`, loc);
  nested(rt, () => m.impl(nativeContext(rt, loc), args) ?? null);
}

/** `upsert records Sb_Parent__c.Ext__c;`: the field as the SObjectField token the statement's static matches by (case dml/133). */
function fieldToken(rt: Interpreter, written: string, loc: A.Loc, records: Value): Value {
  // A bare field (`upsert rows Ext__c;`) belongs to the object of the records (case dml/330).
  const element = /^(?:list<|set<)?([^<>,]+)>?$/i.exec(typeOf(records))?.[1];
  const [object, name, ...rest] = (written.includes('.') || !element ? written : `${element}.${written}`).split('.');
  const describe = object && !rest.length ? rt.schema?.sobject(object) : undefined;
  const field = describe && name ? findField(describe, name) : undefined;
  if (!describe || !field) throw new NotImplementedError(`upsert on ${written}, which is no field of an object the schema lists`, loc);
  return sobjectFieldValue(describe.name, field.name);
}

/** One DML statement, all or none, through the one `$statement` static: [verb, records] and for an upsert the field token. */
function runStatement(rt: Interpreter, args: Value[], loc: A.Loc): void {
  const m = pickOverload(rt.natives.findClass('Database')?.statics.get('$statement') ?? [], args, rt.accepts);
  if (!m) throw new NotImplementedError(`${(args[0] as { v: string }).v} on ${typeOf(args[1]!)}`, loc);
  nested(rt, () => m.impl(nativeContext(rt, loc), args) ?? null);
}
