// Interpreter: going on past a Gap in a gap census run (docs/explanation/design/tests.md) — the catch sites of statements, expressions and field initializers, and the neutral value an expression takes.

import type * as A from '@napex/parser';
import { NotImplementedError, boolean, Decimal, decimal, double, integer, long, string, type ApexType, type Value } from '@napex/plugin-api';
import type { Interpreter } from '../interpreter.ts';
import { NORMAL, RETURN, type Build, type Code, type Run } from './compiled.ts';
import { newNative } from './objects.ts';

type Static = { kind: 'unknown' } | { kind: 'null' } | { kind: 'void' } | { kind: 'named'; name: string; args: Static[] };

const apexTypeOf = (t: Static): ApexType => (t.kind === 'named' ? { name: t.name, args: t.args.map(apexTypeOf) } : { name: 'Object', args: [] });

/** A neutral value of the expression's static type: false, 0, '', an empty collection, otherwise null. */
export function assumedValue(rt: Interpreter, e: A.Expr): Value {
  const t = rt.types.get(e) as Static | undefined;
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

/** A statement that met a Gap is skipped; a skipped `return` returns null, and a skipped declaration leaves its variables null. */
export function skippingGaps(run: Run, s: A.Stmt, b: Build): Run {
  const slots = s.kind === 'LocalVar' ? s.decls.map((d) => b.names.lookup(d.name)!.slot) : [];
  return (rt, f) => {
    const { here } = rt;
    try {
      return run(rt, f);
    } catch (err) {
      if (!(err instanceof NotImplementedError)) throw err;
      rt.census!.record(err, 'skip-statement', s.loc);
      rt.here = here;
      for (const slot of slots) if (f.locals[slot] === undefined) f.locals[slot] = null;
      if (s.kind !== 'Return') return NORMAL;
      f.ret = null;
      return RETURN;
    }
  };
}

/** An expression that met a Gap takes the neutral value of its type. */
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

/** A field initializer that met a Gap leaves the field as it was. Whether the census took it. */
export function pastInitializer(rt: Interpreter, err: unknown, init: A.Expr): boolean {
  if (!rt.census || !(err instanceof NotImplementedError)) return false;
  rt.census.record(err, 'default', init.loc);
  return true;
}
