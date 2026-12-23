// Interpreter: compiling writes — `=`, `op=`, `++` and `--`, and the place an uncommon target refers to.

import * as A from '@napex/parser';
import { NotImplementedError, fieldApexType, findField, idFromText, integer, nullPointer, sobjectOf, string, type SObjectDescribe, type Value } from '@napex/plugin-api';
import type { UserClass } from '@napex/types';
import { anyType, compileExpr, type Frame, type Interpreter, type Place } from '../interpreter.ts';
import { binary } from '../ops.ts';
import { instanceCall } from './call-sites.ts';
import { CUT, NO_PARENT, linked, nullAt, type Build, type Code } from './compiled.ts';
import { isOwnStorage, leftCode, startsWithValue } from './compile-names.ts';
import { converter, slotConverter, type Converter } from './convert.ts';
import { after, before, chainProbe } from './probes.ts';
import { instanceMember, labelValue, leftOfDot, memberAccess, sobjectTypeMember, staticAccess, storageKey, type Access } from './names.ts';
import { ready } from './objects.ts';
import { arith } from './operators.ts';
import { memberPlace, nativeStaticPlace, writeField } from './places.ts';
import { staticType } from './static-types.ts';
import type { ClassInfo } from './world.ts';

type SlotConverter = ReturnType<typeof slotConverter>;

/** `target = value` and `target += value` (and the other `op=`): evaluates the right side, converts it to the target's type, stores it. */
export function assignCode(b: Build, e: A.AssignExpr, value = compileExpr(b, e.value)): Code {
  const { target } = e;
  // Coverage: a plain `=` stores into the target after the value, `op=` loads it before.
  const rhs = (e.op === '=' ? after : before)(value, chainProbe(b, target));
  if (target.kind === 'Name') {
    const local = b.names.lookup(target.name);
    if (local) return assignLocal(b, e, local.slot, local.type, rhs);
  }
  if (e.op === '=' && target.kind === 'Dot' && !isOwnStorage(b, target) && startsWithValue(b, target)) return assignMember(b, e, target, rhs);
  if (target.kind === 'Name' || (target.kind === 'Dot' && !startsWithValue(b, target)) || (target.kind === 'Dot' && isOwnStorage(b, target))) return assignNamed(b, e, target, rhs);
  return assignPlace(b, e, target, rhs);
}

function assignLocal(b: Build, e: A.AssignExpr, slot: number, type: A.TypeRef, rhs: Code): Code {
  if (e.op === '=') {
    const conv = slotConverter(type);
    return (rt, f) => {
      const v = rhs(rt, f);
      rt.here = e.loc;
      return (f.locals[slot] = conv(rt, v, f.owner));
    };
  }
  const combine = compound(e.op);
  const conv = converter(type.name);
  return (rt, f) => {
    const v = rhs(rt, f);
    rt.here = e.loc;
    return (f.locals[slot] = conv(rt, combine(rt, f.locals[slot]!, v)));
  };
}

/** `a op= b` computes `a op b`: arithmetic through arith (String `+`), the bitwise forms through binary. */
function compound(op: Exclude<A.AssignOp, '='>): (rt: Interpreter, a: Value, b: Value) => Value {
  const bit = A.bitwiseOfAssign(op);
  if (bit) return (_, a, b) => binary(bit, a, b);
  const plain = op.slice(0, -1) as '+' | '-' | '*' | '/';
  return (rt, a, b) => arith(rt, plain, a, b);
}

/** A static or unqualified member of a class; the rest of the targets a name can spell go through their place. */
interface NamedTarget {
  access: Access;
  conv: SlotConverter;
  widen: Converter;
  /** The class whose name qualifies the member: it is readied before the value is evaluated. */
  through?: UserClass;
}

function namedTarget(rt: Interpreter, b: Build, owner: UserClass | undefined, target: A.NameExpr | A.DotExpr): NamedTarget | undefined {
  const of = (access: Access, through?: UserClass): NamedTarget => ({ access, conv: slotConverter(access.type), widen: converter(access.type.name), ...(through && { through }) });
  if (target.kind === 'Name' || isOwnStorage(b, target)) {
    const access = memberAccess(rt, b, owner, target.name);
    if (!access) throw new NotImplementedError(`variable '${target.name}'`, target.loc);
    return of(access);
  }
  if (labelValue(rt, b, owner, target)) return undefined;
  const left = leftOfDot(rt, b, owner, target.target);
  const access = 'cls' in left ? staticAccess(left.cls, target.name) : undefined;
  return access && of(access, (left as { cls: UserClass }).cls);
}

function assignNamed(b: Build, e: A.AssignExpr, target: A.NameExpr | A.DotExpr, rhs: Code): Code {
  const link = linked(b, (rt, f) => namedTarget(rt, b, f.owner, target));
  const otherwise = target.kind === 'Dot' && e.op === '=' ? assignMember(b, e, target, rhs) : assignPlace(b, e, target, rhs);
  const combine = e.op === '=' ? undefined : compound(e.op);
  return (rt, f) => {
    rt.here = e.loc;
    const to = link(rt, f);
    if (!to) return otherwise(rt, f);
    if (to.through) ready(rt, to.through);
    to.access.prepare?.(rt);
    const v = rhs(rt, f);
    rt.here = e.loc;
    const value = combine ? to.widen(rt, combine(rt, to.access.read(rt, f), v)) : to.conv(rt, v, f.owner);
    to.access.write(rt, f, value);
    return value;
  };
}

/** `value.name = x`, remembering the last class or object written to. The value left of the dot is evaluated, and refused when null, before `x`. */
function assignMember(b: Build, e: A.AssignExpr, target: A.DotExpr, rhs: Code): Code {
  if (!startsWithValue(b, target)) {
    const fast = memberWriter(b, e, target, rhs);
    const slow = assignPlace(b, e, target, rhs);
    const onValue = linked(b, (rt, f) => !labelValue(rt, b, f.owner, target) && 'value' in leftOfDot(rt, b, f.owner, target.target));
    return (rt, f) => (onValue(rt, f) ? fast(rt, f) : slow(rt, f));
  }
  return memberWriter(b, e, target, rhs);
}

function memberWriter(b: Build, e: A.AssignExpr, target: A.DotExpr, rhs: Code): Code {
  const left = leftCode(b, target.target, target.loc);
  const key = target.name.toLowerCase();
  let info: ClassInfo | undefined;
  let stored = '';
  let conv: SlotConverter | undefined;
  let describe: SObjectDescribe | undefined;
  let field: ReturnType<typeof findField>;
  let fieldConv: Converter | undefined;
  return (rt, f) => {
    const on = left(rt, f);
    if (on === null && !target.safe) return nullAt(rt, target.loc);
    if (on !== null && on.t === 'Ref') {
      const obj = on.v;
      if (obj.user !== undefined) {
        const now = obj.user as ClassInfo;
        if (now !== info && now.world === rt.world) {
          const found = instanceMember(rt, now.cls, key);
          // A coverage run writes an auto property through writeProperty, which counts it.
          if (found && (found.decl.kind === 'Field' || (found.decl.setter?.body === null && !b.marks))) {
            info = now;
            stored = storageKey(found, now.cls.name);
            conv = slotConverter(found.decl.type);
          }
        }
        if (now === info && now.world === rt.world) {
          const v = rhs(rt, f);
          rt.here = e.loc;
          const value = conv!(rt, v, f.owner);
          obj.fields.set(stored, value);
          return value;
        }
      } else {
        const s = sobjectOf(obj);
        if (s) {
          if (s.describe !== describe) {
            describe = s.describe;
            field = findField(describe, target.name);
            fieldConv = field && converter(fieldApexType(field));
          }
          if (field) {
            const to = field;
            const as = fieldConv!;
            const v = rhs(rt, f);
            rt.here = e.loc;
            const value = as(rt, v);
            writeField(s, to, value);
            return value;
          }
        }
      }
    }
    rt.here = target.loc;
    const place = memberTarget(rt, on, target);
    const v = rhs(rt, f);
    rt.here = e.loc;
    const value = slotConverter(place.type)(rt, v, f.owner);
    place.set(value);
    return value;
  };
}

/** The place `on.name` refers to, `on` evaluated as a link. */
function memberTarget(rt: Interpreter, on: Value, target: A.DotExpr): Place {
  if (on === CUT || ((on === null || on === NO_PARENT) && target.safe)) return { type: anyType(target.loc), get: () => null, set: () => {} };
  if (on === NO_PARENT) {
    return {
      type: anyType(target.loc),
      parent: true,
      get: () => null,
      set: () => {
        throw nullPointer();
      },
    };
  }
  if (on === null) return nullAt(rt, target.loc);
  return memberPlace(rt, on, target.name, target.loc);
}

function assignPlace(b: Build, e: A.AssignExpr, target: A.Expr, rhs: Code): Code {
  const placeAt = placeCode(b, target, e.loc);
  const combine = e.op === '=' ? undefined : compound(e.op);
  return (rt, f) => {
    const place = placeAt(rt, f);
    const v = rhs(rt, f);
    rt.here = e.loc;
    const value = combine ? converter(place.type.name)(rt, combine(rt, place.get(), v)) : slotConverter(place.type)(rt, v, f.owner);
    place.set(value);
    return value;
  };
}

/** What a target refers to, its own operands evaluated. `loc`: where an error in reaching it is. */
export function placeCode(b: Build, target: A.Expr, loc: A.Loc): (rt: Interpreter, f: Frame) => Place {
  switch (target.kind) {
    case 'Name': {
      const local = b.names.lookup(target.name);
      if (local) {
        const { slot, type } = local;
        return (_, f) => ({ type, get: () => f.locals[slot]!, set: (v) => void (f.locals[slot] = v) });
      }
      return namedPlace(b, target, loc);
    }
    case 'Dot': {
      if (isOwnStorage(b, target)) return namedPlace(b, target, loc);
      const left = leftCode(b, target.target, target.loc);
      const onValue = (rt: Interpreter, f: Frame): Place => {
        const on = left(rt, f);
        rt.here = loc;
        return memberTarget(rt, on, target);
      };
      if (startsWithValue(b, target)) return onValue;
      const link = linked(b, (rt, f) => staticPlaceCode(rt, b, f.owner, target) ?? onValue);
      return (rt, f) => {
        rt.here = loc;
        return link(rt, f)(rt, f);
      };
    }
    case 'Index':
      return indexPlace(b, target, loc);
    case 'Unsupported':
      return () => {
        throw new NotImplementedError(target.feature, target.loc);
      };
    default:
      return () => {
        throw new NotImplementedError(`assignment to ${target.kind}`, target.loc);
      };
  }
}

const accessPlace = (rt: Interpreter, f: Frame, access: Access): Place => ({ type: access.type, get: () => access.read(rt, f), set: (v) => access.write(rt, f, v) });

function namedPlace(b: Build, target: A.NameExpr | A.DotExpr, loc: A.Loc): (rt: Interpreter, f: Frame) => Place {
  const link = linked(b, (rt, f) => namedTarget(rt, b, f.owner, target)!.access);
  return (rt, f) => {
    rt.here = loc;
    const access = link(rt, f);
    access.prepare?.(rt);
    return accessPlace(rt, f, access);
  };
}

/** The place of a dotted name that starts with a type; undefined when it starts with a value. */
function staticPlaceCode(rt: Interpreter, b: Build, owner: UserClass | undefined, target: A.DotExpr): ((rt: Interpreter, f: Frame) => Place) | undefined {
  const readOnly = (type: string, value: Value) => (): Place => ({ type: { name: type, args: [], loc: target.loc }, get: () => value, set: () => {} });
  const label = labelValue(rt, b, owner, target);
  if (label) return readOnly('String', label.value);
  const left = leftOfDot(rt, b, owner, target.target);
  if ('value' in left) return undefined;
  if ('native' in left) return (now) => nativeStaticPlace(now, left.native, target.name, target.loc);
  if ('sobject' in left) {
    const { type, value } = sobjectTypeMember(rt, left.sobject, target.name, target.loc);
    return readOnly(type, value);
  }
  const access = staticAccess(left.cls, target.name);
  if (!access) throw new NotImplementedError(`static member '${left.cls.name}.${target.name}'`, target.loc);
  return (now, f) => {
    ready(now, left.cls);
    access.prepare?.(now);
    return accessPlace(now, f, access);
  };
}

/** `xs[i]` reads through `get(i)` and writes through `set(i, v)` (docs/explanation/design/language.md). */
function indexPlace(b: Build, e: A.IndexExpr, loc: A.Loc): (rt: Interpreter, f: Frame) => Place {
  const list = compileExpr(b, e.target);
  const index = compileExpr(b, e.index);
  const get = instanceCall('get', 1, e.loc);
  const set = instanceCall('set', 2, e.loc);
  return (rt, f) => {
    const on = list(rt, f);
    const at = index(rt, f);
    if (on === null) return nullAt(rt, loc);
    rt.here = loc;
    const element = on.t === 'Ref' ? on.v.type.args[0] : undefined;
    return {
      type: { name: element?.name ?? 'Object', args: [], loc: e.loc },
      get: () => {
        const v = get(rt, on, [at]);
        // A List<String> read as a List<Id> gives the 18-character Id of the text it holds (cases types/150, 151).
        const asId = element?.name === 'String' && v?.t === 'String' && staticType(rt, e, f.owner, b) === 'Id';
        return asId ? string(idFromText(v.v)) : v;
      },
      set: (v) => void set(rt, on, [at, v]),
    };
  };
}

const ONE = integer(1);

/** `x++`, `--x`. */
export const updateCode = (b: Build, e: A.UpdateExpr): Code => after(stepCode(b, e), chainProbe(b, e.target));

function stepCode(b: Build, e: A.UpdateExpr): Code {
  const op = e.op === '++' ? '+' : '-';
  const step = e.op === '++' ? 1 : -1;
  const { prefix } = e;
  const local = e.target.kind === 'Name' ? b.names.lookup(e.target.name) : undefined;
  if (local) {
    const { slot, type } = local;
    const conv = converter(type.name);
    return (rt, f) => {
      const old = f.locals[slot]!;
      if (old !== null && old.t === 'Integer') {
        const next = (f.locals[slot] = integer(old.v + step));
        return prefix ? next : old;
      }
      rt.here = e.loc;
      const next = (f.locals[slot] = conv(rt, binary(op, old, ONE)));
      return prefix ? next : old;
    };
  }
  const placeAt = placeCode(b, e.target, e.loc);
  return (rt, f) => {
    const place = placeAt(rt, f);
    const old = place.get();
    rt.here = e.loc;
    const next = converter(place.type.name)(rt, binary(op, old, ONE));
    place.set(next);
    return prefix ? next : old;
  };
}
