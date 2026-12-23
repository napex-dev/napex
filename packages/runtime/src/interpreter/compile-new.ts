// Interpreter: compiling `new` — a user class, an SObject with its fields, or a native class with its collection creator.

import type * as A from '@napex/parser';
import {
  NotImplementedError,
  checkedId,
  fieldApexType,
  findField,
  findRelationship,
  formatType,
  isWriteable,
  newSObject,
  ref,
  setField,
  setParent,
  sobjectOf,
  toApexString,
  type SObjectDescribe,
  type SObjectState,
  type Value,
} from '@napex/plugin-api';
import type { UserClass } from '@napex/types';
import { compileExpr, type Interpreter } from '../interpreter.ts';
import { instanceCall } from './call-sites.ts';
import { assignCode } from './compile-assign.ts';
import { argumentCodes, linked, nullAt, type Build, type CallSite, type Code } from './compiled.ts';
import { newUser } from './construct.ts';
import { nativeContext } from './context.ts';
import { converter } from './convert.ts';
import { chosenConstructor } from './dispatch.ts';
import { newNative, ready } from './objects.ts';
import { apexType, lookupClass, sobjectType } from './typing.ts';

export function newCode(b: Build, e: A.NewExpr): Code {
  // `new Account(Name = 'x')`: the names are fields, not variables, so only the values are code.
  const fields = e.args.map((arg) => ({ arg, value: arg.kind === 'Assign' ? compileExpr(b, arg.value) : undefined }));
  const args = argumentCodes(fields.map(({ arg, value }) => (arg.kind === 'Assign' ? assignCode(b, arg, value) : compileExpr(b, arg))));
  const creator = collectionCreator(b, e);
  const site: CallSite = { exprs: e.args, b };
  const code = linked(b, (rt, f): Code => {
    const plain = !e.type.args.length;
    const cls = plain ? lookupClass(rt, e.type.name, f.owner) : undefined;
    if (cls) return onUserClass(rt, cls, e, args, site);
    const sobject = !plain || e.init || rt.natives.findClass(e.type.name) ? undefined : sobjectType(rt, e.type.name);
    return sobject ? onSObject(sobject, e, fields) : onNative(rt, f.owner, e, args, fields, creator);
  });
  return (rt, f) => {
    rt.here = e.loc;
    return code(rt, f)(rt, f);
  };
}

type Args = ReturnType<typeof argumentCodes>;
type Named = readonly { arg: A.Expr; value: Code | undefined }[];

function onUserClass(rt: Interpreter, cls: UserClass, e: A.NewExpr, args: Args, site: CallSite): Code {
  if (e.init) throw new NotImplementedError(`collection initializer on class ${cls.name}`, e.loc);
  const chosen = chosenConstructor(rt, e);
  return (now, f) => {
    ready(now, cls);
    const given = args(now, f);
    now.here = e.loc;
    return newUser(now, cls, given, e.loc, chosen, chosen ? undefined : { site, owner: f.owner });
  };
}

/** `new Account(Name = 'x', ...)`: fields are set in the order written (case sobjects/001). */
function onSObject(describe: SObjectDescribe, e: A.NewExpr, named: Named): Code {
  const setters = named.map(({ arg, value }): ((rt: Interpreter, s: SObjectState, f: Parameters<Code>[1]) => void) => {
    if (arg.kind !== 'Assign' || arg.op !== '=' || arg.target.kind !== 'Name') {
      return () => {
        throw new NotImplementedError(`new ${describe.name} with an argument that is not Field = value`, arg.loc);
      };
    }
    const { name } = arg.target;
    const field = findField(describe, name);
    const lookup = field ? undefined : findRelationship(describe, name);
    if (lookup) return (rt, s, f) => setParent(s, lookup, value!(rt, f));
    // A test may build a change event with its header; elsewhere it is unrecorded (case tests/Tst_ChangeEventHeader).
    const writeable = field && isWriteable(field, describe);
    const conv = field && converter(fieldApexType(field));
    return (rt, s, f) => {
      if (!field || !(writeable || (field.type === 'complexvalue' && rt.test))) throw new NotImplementedError(`field '${name}' on ${describe.name}, which the schema does not list as writeable`, arg.loc);
      const v = value!(rt, f);
      rt.here = e.loc;
      const held = conv!(rt, v);
      setField(s, field, field.type === 'id' ? checkedId(describe, held) : held);
    };
  });
  return (rt, f) => {
    const obj = newSObject(describe);
    const s = sobjectOf(obj)!;
    for (const set of setters) set(rt, s, f);
    return ref(obj);
  };
}

/**
 * `new` on a native class. Collection creators construct with no arguments,
 * then call `add(x)` per element or `put(k, v)` per pair (docs/explanation/design/language.md);
 * `new T[n]` adds n nulls.
 */
function onNative(rt: Interpreter, owner: UserClass | undefined, e: A.NewExpr, args: Args, given: Named, fill: ReturnType<typeof collectionCreator>): Code {
  const type = apexType(rt, e.type, owner);
  const named = rt.natives.findClass(type.name)?.namedArgument;
  return (now, f) => {
    const values = named ? [] : args(now, f);
    now.here = e.loc;
    const obj = newNative(now, type, values, e.loc);
    if (named) {
      for (const { arg, value } of given) {
        const taken = arg.kind === 'Assign' && arg.op === '=' && arg.target.kind === 'Name' && obj.t === 'Ref' && named(nativeContext(now, arg.loc), obj.v, arg.target.name, value!(now, f));
        if (!taken) throw new NotImplementedError(`this argument of new ${formatType(type)}`, arg.loc);
      }
    }
    fill?.(now, f, obj);
    return obj;
  };
}

function collectionCreator(b: Build, e: A.NewExpr): ((rt: Interpreter, f: Parameters<Code>[1], obj: Exclude<Value, null>) => void) | undefined {
  const { init } = e;
  if (init?.kind === 'Elements') {
    const add = init.values.map((x) => ({ value: compileExpr(b, x), call: instanceCall('add', 1, x.loc) }));
    return (rt, f, obj) => {
      for (const { value, call } of add) {
        const v = value(rt, f);
        rt.here = e.loc;
        call(rt, obj, [v]);
      }
    };
  }
  if (init?.kind === 'Pairs') {
    const put = init.pairs.map((p) => ({ key: compileExpr(b, p.key), value: compileExpr(b, p.value), call: instanceCall('put', 2, p.key.loc) }));
    return (rt, f, obj) => {
      for (const { key, value, call } of put) {
        const pair = [key(rt, f), value(rt, f)];
        rt.here = e.loc;
        call(rt, obj, pair);
      }
    };
  }
  if (init?.kind !== 'Size') return undefined;
  const size = compileExpr(b, init.size);
  const add = instanceCall('add', 1, e.loc);
  return (rt, f, obj) => {
    const n = size(rt, f);
    if (n === null) return nullAt(rt, e.loc);
    rt.here = e.loc;
    if (n.t !== 'Integer' || n.v < 0) throw new NotImplementedError(`array size ${toApexString(n)}`, init.size.loc);
    for (let i = 0; i < n.v; i++) add(rt, obj, [null]);
  };
}
