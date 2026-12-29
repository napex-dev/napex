// Interpreter: compiling `new` — a user class, an SObject with its fields, or a native class with its collection creator.

import type { Run, Code } from '../run/run.ts';
import type * as A from '@napex/apex-parser';
import { HEAP_BYTES, NotImplementedError, checkedId, fieldApexType, findField, findRelationship, formatType, isReadOnlyYetSettable, isWriteable, newSObject, ref, setField, setParent, sobjectOf, toApexString, type SObjectDescribe, type SObjectState, type Value } from '@napex/apex-model';
import type { UserClass } from '@napex/apex-type-checker';
import { compileExpr } from './compile.ts';
import { instanceCall } from './call-sites.ts';
import { assignCode } from './compile-assign.ts';
import { argumentCodes, linked, nullAt } from './compiled.ts';
import type { Build, CallSite } from '../program/scope.ts';
import { newUser } from '../calls/construct.ts';
import { converter } from '../types/convert.ts';
import { isIdTypeName } from '../program/type-names.ts';
import { chosenConstructor } from '../program/dispatch.ts';
import { newNative } from '../calls/native-objects.ts';
import { ready } from '../calls/members.ts';
import { apexType } from '../types/typing.ts';
import { lookupClass, sobjectType } from '../program/classes.ts';
import { Program } from '../program/program.ts';

export function newCode(b: Build, e: A.NewExpr): Code {
  const fields = e.args.map((arg) => ({ arg, value: arg.kind === 'Assign' ? compileExpr(b, arg.value) : undefined }));
  const args = argumentCodes(fields.map(({ arg, value }) => (arg.kind === 'Assign' ? assignCode(b, arg, value) : compileExpr(b, arg))));
  const creator = collectionCreator(b, e);
  const site: CallSite = { exprs: e.args, b };
  const code = linked(b, (program, owner): Code => {
    const plain = !e.type.args.length;
    const cls = plain ? lookupClass(program, e.type.name, owner) : undefined;
    if (cls) return onUserClass(program, cls, e, args, site);
    const sobject = !plain || e.init || program.natives.findClass(e.type.name) ? undefined : sobjectType(program, e.type.name);
    return sobject ? onSObject(sobject, e, fields) : onNative(program, owner, e, args, fields, creator);
  });
  return (rt, f) => {
    rt.at(e.loc);
    return code(rt, f)(rt, f);
  };
}

type Args = ReturnType<typeof argumentCodes>;
type Named = readonly { arg: A.Expr; value: Code | undefined }[];

function onUserClass(program: Program, cls: UserClass, e: A.NewExpr, args: Args, site: CallSite): Code {
  if (e.init) throw new NotImplementedError(`collection initializer on class ${cls.name}`, e.loc);
  const chosen = chosenConstructor(program, e);
  return (now, f) => {
    ready(now, cls);
    const given = args(now, f);
    now.at(e.loc);
    return newUser(now, cls, given, e.loc, chosen, chosen ? undefined : { site, owner: f.owner, script: now.scriptFrame });
  };
}

function onSObject(describe: SObjectDescribe, e: A.NewExpr, named: Named): Code {
  const setters = named.map(({ arg, value }): ((rt: Run, s: SObjectState, f: Parameters<Code>[1]) => void) => {
    if (arg.kind !== 'Assign' || arg.op !== '=' || arg.target.kind !== 'Name') {
      return () => {
        throw new NotImplementedError(`new ${describe.name} with an argument that is not Field = value`, arg.loc);
      };
    }
    const { name } = arg.target;
    const field = findField(describe, name);
    const lookup = field ? undefined : findRelationship(describe, name);
    if (lookup) return (rt, s, f) => setParent(s, lookup, value!(rt, f));
    const writeable = field && (isWriteable(field, describe) || isReadOnlyYetSettable(field, describe));
    const conv = field && converter(fieldApexType(field));
    return (rt, s, f) => {
      if (!field || !(writeable || (field.type === 'complexvalue' && rt.test))) throw new NotImplementedError(`field '${name}' on ${describe.name}, which the schema does not list as writeable`, arg.loc, 'project-data');
      const v = value!(rt, f);
      rt.at(e.loc);
      const held = conv!(rt.program, v);
      setField(s, field, field.type === 'id' ? checkedId(describe, held) : held);
    };
  });
  const bytes = HEAP_BYTES.object + setters.length * HEAP_BYTES.fieldInRecord;
  return (rt, f) => {
    rt.allocate(bytes);
    const obj = newSObject(describe);
    const s = sobjectOf(obj)!;
    for (const set of setters) set(rt, s, f);
    return ref(obj);
  };
}

function onNative(program: Program, owner: UserClass | undefined, e: A.NewExpr, args: Args, given: Named, fill: ReturnType<typeof collectionCreator>): Code {
  const type = apexType(program, e.type, owner);
  const named = program.natives.findClass(type.name)?.namedArgument;
  return (now, f) => {
    const values = named ? [] : args(now, f);
    now.at(e.loc);
    const obj = newNative(now, type, values, e.loc);
    if (named) {
      for (const { arg, value } of given) {
        const taken = arg.kind === 'Assign' && arg.op === '=' && arg.target.kind === 'Name' && obj.t === 'Ref' && named(now.context(arg.loc), obj.v, arg.target.name, value!(now, f));
        if (!taken) throw new NotImplementedError(`this argument of new ${formatType(type)}`, arg.loc);
      }
    }
    fill?.(now, f, obj);
    return obj;
  };
}

const elementConverter = (type: A.TypeRef | undefined) => (type && isIdTypeName(type.name) ? converter(type.name) : undefined);

function collectionCreator(b: Build, e: A.NewExpr): ((rt: Run, f: Parameters<Code>[1], obj: Exclude<Value, null>) => void) | undefined {
  const { init } = e;
  if (init?.kind === 'Elements') {
    const as = elementConverter(e.type.args[0]);
    const add = init.values.map((x) => ({ value: compileExpr(b, x), call: instanceCall('add', 1, x.loc) }));
    return (rt, f, obj) => {
      for (const { value, call } of add) {
        const v = value(rt, f);
        rt.at(e.loc);
        call(rt, obj, [as ? as(rt.program, v) : v]);
      }
    };
  }
  if (init?.kind === 'Pairs') {
    const as = elementConverter(e.type.args[1]);
    const put = init.pairs.map((p) => ({ key: compileExpr(b, p.key), value: compileExpr(b, p.value), call: instanceCall('put', 2, p.key.loc) }));
    return (rt, f, obj) => {
      for (const { key, value, call } of put) {
        const pair = [key(rt, f), value(rt, f)];
        rt.at(e.loc);
        if (as) pair[1] = as(rt.program, pair[1]!);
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
    rt.at(e.loc);
    if (n.t !== 'Integer' || n.v < 0) throw new NotImplementedError(`array size ${toApexString(n)}`, init.size.loc);
    for (let i = 0; i < n.v; i++) add(rt, obj, [null]);
  };
}
