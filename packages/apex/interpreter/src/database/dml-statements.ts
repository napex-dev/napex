// Interpreter: DML statements and System.runAs.

import type { Run, Completion } from '../run/run.ts';
import type * as A from '@napex/apex-parser';
import { ApexException, NotImplementedError, boolean, findField, getField, sobjectFieldValue, sobjectOf, string, type Value, type StatementHooks } from '@napex/apex-model';
import { typeOf } from '../operators/literals.ts';
import { pickOverload } from '../program/registry.ts';
import { nested } from '../calls/frames.ts';
import { takes } from '../program/accepts.ts';

export function runAs(rt: Run, user: Value, loc: A.Loc, body: () => Completion): Completion {
  if (!rt.test) throw new ApexException('System.TypeException', 'System.runAs can only be used within a test method: ');
  if (user === null) {
    const npe = new ApexException('System.NullPointerException', 'Attempt to de-reference a null object', null);
    rt.raisedNowhere(npe);
    throw npe;
  }
  const record = user.t === 'Ref' ? sobjectOf(user.v) : undefined;
  if (!record || record.describe.name !== 'User') throw new NotImplementedError('System.runAs(Version)', loc);
  const idField = findField(record.describe, 'Id')!;
  if (getField(record, idField) === null) runStatement(rt, [string('insert'), user], loc);
  const id = getField(record, idField);
  return statementHooks(rt, 'System.runAs', loc).runAs(rt.context(loc), id?.t === 'String' ? id.v : null, body);
}

function statementHooks(rt: Run, what: string, loc: A.Loc): StatementHooks {
  const hooks = rt.program.natives.statementHooks;
  if (!hooks) throw new NotImplementedError(what, loc);
  return hooks;
}

export function dml(rt: Run, s: A.DmlStmt, records: Value, others: Value): void {
  if (s.op === 'merge') return merge(rt, records, others, s.loc);
  const args = [string(s.op), records];
  if (s.field) args.push(fieldToken(rt, s.field, s.loc, records));
  if (s.access !== 'system' && s.access !== 'user') return runStatement(rt, args, s.loc);
  statementHooks(rt, `${s.op} as ${s.access}`, s.loc).inAccessMode(rt.context(s.loc), s.access, () => runStatement(rt, args, s.loc));
}

function merge(rt: Run, master: Value, duplicates: Value, loc: A.Loc): void {
  const args = [master, duplicates, boolean(true)];
  const m = pickOverload(rt.program.natives.findClass('Database')?.statics.get('merge') ?? [], args, (param, v) => takes(rt.program, param, v));
  if (!m) throw new NotImplementedError(`merge on ${typeOf(master)}`, loc);
  nested(rt, () => m.impl(rt.context(loc), args) ?? null);
}

function fieldToken(rt: Run, written: string, loc: A.Loc, records: Value): Value {
  const element = /^(?:list<|set<)?([^<>,]+)>?$/i.exec(typeOf(records))?.[1];
  const [object, name, ...rest] = (written.includes('.') || !element ? written : `${element}.${written}`).split('.');
  const describe = object && !rest.length ? rt.program.schema?.sobject(object) : undefined;
  const field = describe && name ? findField(describe, name) : undefined;
  if (!describe || !field) throw new NotImplementedError(`upsert on ${written}, which is no field of an object the schema lists`, loc, 'project-data');
  return sobjectFieldValue(describe.name, field.name);
}

function runStatement(rt: Run, args: Value[], loc: A.Loc): void {
  const m = pickOverload(rt.program.natives.findClass('Database')?.statics.get('$statement') ?? [], args, (param, v) => takes(rt.program, param, v));
  if (!m) throw new NotImplementedError(`${(args[0] as { v: string }).v} on ${typeOf(args[1]!)}`, loc);
  nested(rt, () => m.impl(rt.context(loc), args) ?? null);
}
