// Interpreter: going on past a Gap in a gap census run (docs/explanation/design/tests.md) — the catch sites of statements, expressions and field initializers, and the neutral value an expression takes.

import { type Run, NORMAL, RETURN, type Code, type Exec } from './run.ts';
import type * as A from '@napex/apex-parser';
import type { StaticType } from '@napex/apex-type-checker';
import { NotImplementedError, boolean, Decimal, decimal, double, integer, long, string, type ApexType, type Value } from '@napex/apex-model';
import type { Build } from '../program/scope.ts';
import { newNative } from '../calls/native-objects.ts';

const apexTypeOf = (t: StaticType): ApexType => (t.kind === 'named' ? { name: t.name, args: t.args.map(apexTypeOf) } : { name: 'Object', args: [] });

function assumedValue(rt: Run, e: A.Expr): Value {
  const t = rt.program.types.get(e);
  if (!t || t.kind !== 'named') return null;
  switch (t.name.toLowerCase()) {
    case 'boolean':
      return boolean(false);
    case 'integer':
      return integer(0);
    case 'long':
      return long(0n);
    case 'decimal':
      return decimal(Decimal.fromInt(0));
    case 'double':
      return double(0);
    case 'string':
      return string('');
    case 'list':
    case 'set':
    case 'map':
      try {
        return newNative(rt, apexTypeOf(t), [], e.loc);
      } catch {
        return null;
      }
    default:
      return null;
  }
}

export function skippingGaps(run: Exec, s: A.Stmt, b: Build): Exec {
  const slots = s.kind === 'LocalVar' ? s.decls.map((d) => b.names.lookup(d.name)!.slot) : [];
  return (rt, f) => {
    const { here } = rt;
    try {
      return run(rt, f);
    } catch (err) {
      if (!(err instanceof NotImplementedError)) throw err;
      rt.census!.record(err, 'skip-statement', s.loc);
      rt.at(here);
      for (const slot of slots) if (f.locals[slot] === undefined) f.locals[slot] = null;
      if (s.kind !== 'Return') return NORMAL;
      f.ret = null;
      return RETURN;
    }
  };
}

export function pastGaps(code: Code, e: A.Expr): Code {
  return (rt, f) => {
    try {
      return code(rt, f);
    } catch (err) {
      if (!(err instanceof NotImplementedError)) throw err;
      rt.census!.record(err, 'default', e.loc);
      return assumedValue(rt, e);
    }
  };
}

export function pastInitializer(rt: Run, err: unknown, init: A.Expr): boolean {
  if (!rt.census || !(err instanceof NotImplementedError)) return false;
  rt.census.record(err, 'default', init.loc);
  return true;
}
