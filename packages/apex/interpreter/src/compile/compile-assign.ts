// Interpreter: compiling writes — `=`, `op=`, `++` and `--`, and the place an uncommon target refers to.

import type { Frame, Build, CodeFrame } from '../program/scope.ts';
import type { Run, Code } from '../run/run.ts';
import * as A from '@napex/apex-parser';
import { NotImplementedError, fieldApexType, findField, asId, idFromText, integer, nullPointer, sobjectOf, type SObjectDescribe, type Value } from '@napex/apex-model';
import type { UserClass } from '@napex/apex-type-checker';
import { anyType } from '../program/type-names.ts';
import { compileExpr } from './compile.ts';
import { binary } from '../operators/ops.ts';
import { instanceCall } from './call-sites.ts';
import { CUT, NO_PARENT, linked, nullAt } from './compiled.ts';
import { isOwnStorage, leftCode, startsWithValue } from './compile-names.ts';
import { asElement, converter, slotConverter, type Converter } from '../types/convert.ts';
import { after, before, chainProbe } from '../coverage/probes.ts';
import { instanceMember, labelValue, leftOfDot, storageKey, memberNamed, staticMember } from '../program/names.ts';
import { sobjectTypeMember, memberPlace, nativeStaticPlace, writeField, type Place } from '../calls/places.ts';
import { type Access, ready, optionalAccess } from '../calls/members.ts';
import { arith } from '../operators/value-semantics.ts';
import { foundNoRow } from '../types/typing.ts';
import { staticType } from '../types/static-types.ts';
import type { ClassInfo } from '../program/world.ts';
import { Program } from '../program/program.ts';

type SlotConverter = ReturnType<typeof slotConverter>;

export function assignCode(b: Build, e: A.AssignExpr, value = compileExpr(b, e.value)): Code {
  const { target } = e;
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
      rt.at(e.loc);
      return (f.locals[slot] = conv(rt.program, v, f.owner));
    };
  }
  const combine = compound(e.op);
  const conv = converter(type.name);
  return (rt, f) => {
    const v = rhs(rt, f);
    rt.at(e.loc);
    return (f.locals[slot] = conv(rt.program, combine(rt, f.locals[slot]!, v)));
  };
}

function compound(op: Exclude<A.AssignOp, '='>): (rt: Run, a: Value, b: Value) => Value {
  const bit = A.bitwiseOfAssign(op);
  if (bit) return (_, a, b) => binary(bit, a, b);
  const plain = A.arithmeticOfAssign(op)!;
  return (rt, a, b) => arith(rt, plain, a, b);
}

interface NamedTarget {
  access: Access;
  conv: SlotConverter;
  widen: Converter;
  through?: UserClass;
}

function namedTarget(program: Program, b: Build, owner: UserClass | undefined, target: A.NameExpr | A.DotExpr, script: CodeFrame | undefined): NamedTarget | undefined {
  const of = (access: Access, through?: UserClass): NamedTarget => ({ access, conv: slotConverter(access.type), widen: converter(access.type.name), ...(through && { through }) });
  if (target.kind === 'Name' || isOwnStorage(b, target)) {
    const access = optionalAccess(memberNamed(program, b, owner, target.name, script));
    if (!access) throw new NotImplementedError(`variable '${target.name}'`, target.loc);
    return of(access);
  }
  if (labelValue(program, b, owner, target, script)) return undefined;
  const left = leftOfDot(program, b, owner, target, script);
  const access = 'cls' in left ? optionalAccess(staticMember(left.cls, target.name)) : undefined;
  return access && of(access, (left as { cls: UserClass }).cls);
}

function assignNamed(b: Build, e: A.AssignExpr, target: A.NameExpr | A.DotExpr, rhs: Code): Code {
  const link = linked(b, (program, owner, script) => namedTarget(program, b, owner, target, script));
  const otherwise = target.kind === 'Dot' && e.op === '=' ? assignMember(b, e, target, rhs) : assignPlace(b, e, target, rhs);
  const combine = e.op === '=' ? undefined : compound(e.op);
  return (rt, f) => {
    rt.at(e.loc);
    const to = link(rt, f);
    if (!to) return otherwise(rt, f);
    if (to.through) ready(rt, to.through);
    to.access.prepare?.(rt);
    const v = rhs(rt, f);
    rt.at(e.loc);
    const value = combine ? to.widen(rt.program, combine(rt, to.access.read(rt, f), v)) : to.conv(rt.program, v, f.owner);
    to.access.write(rt, f, value);
    return value;
  };
}

function assignMember(b: Build, e: A.AssignExpr, target: A.DotExpr, rhs: Code): Code {
  if (!startsWithValue(b, target)) {
    const fast = memberWriter(b, e, target, rhs);
    const slow = assignPlace(b, e, target, rhs);
    const onValue = linked(b, (program, owner, script) => !labelValue(program, b, owner, target, script) && 'value' in leftOfDot(program, b, owner, target, script));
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
        if (now !== info && now.world === rt.program.world) {
          const found = instanceMember(rt.program, now.cls, key);
          if (found && (found.decl.kind === 'Field' || (found.decl.setter?.body === null && !b.marks))) {
            info = now;
            stored = storageKey(found, now.cls.name);
            conv = slotConverter(found.decl.type);
          }
        }
        if (now === info && now.world === rt.program.world) {
          const v = rhs(rt, f);
          rt.at(e.loc);
          const value = conv!(rt.program, v, f.owner);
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
            rt.at(e.loc);
            const value = as(rt.program, v);
            writeField(rt, e.loc, s, to, value);
            return value;
          }
        }
      }
    }
    rt.at(target.loc);
    const place = memberTarget(rt, on, target);
    const v = rhs(rt, f);
    rt.at(e.loc);
    const value = slotConverter(place.type)(rt.program, v, f.owner);
    place.set(value);
    return value;
  };
}

function memberTarget(rt: Run, on: Value, target: A.DotExpr): Place {
  if (on === CUT || (target.safe && (on === null || on === NO_PARENT || foundNoRow(on)))) return { type: anyType(target.loc), get: () => null, set: () => {} };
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
    rt.at(e.loc);
    const made = combine ? converter(place.type.name)(rt.program, combine(rt, place.get(), v)) : slotConverter(place.type)(rt.program, v, f.owner);
    const value = target.kind === 'Index' ? asElement(v, made) : made;
    place.set(value);
    return value;
  };
}

export function placeCode(b: Build, target: A.Expr, loc: A.Loc): (rt: Run, f: Frame) => Place {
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
      const onValue = (rt: Run, f: Frame): Place => {
        const on = left(rt, f);
        rt.at(loc);
        return memberTarget(rt, on, target);
      };
      if (startsWithValue(b, target)) return onValue;
      const link = linked(b, (program, owner, script) => staticPlaceCode(program, b, owner, target, script) ?? onValue);
      return (rt, f) => {
        rt.at(loc);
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

const accessPlace = (rt: Run, f: Frame, access: Access): Place => ({ type: access.type, get: () => access.read(rt, f), set: (v) => access.write(rt, f, v) });

function namedPlace(b: Build, target: A.NameExpr | A.DotExpr, loc: A.Loc): (rt: Run, f: Frame) => Place {
  const link = linked(b, (program, owner, script) => namedTarget(program, b, owner, target, script)!.access);
  return (rt, f) => {
    rt.at(loc);
    const access = link(rt, f);
    access.prepare?.(rt);
    return accessPlace(rt, f, access);
  };
}

function staticPlaceCode(program: Program, b: Build, owner: UserClass | undefined, target: A.DotExpr, script: CodeFrame | undefined): ((rt: Run, f: Frame) => Place) | undefined {
  const readOnly = (type: string, value: Value) => (): Place => ({ type: { name: type, args: [], loc: target.loc }, get: () => value, set: () => {} });
  const label = labelValue(program, b, owner, target, script);
  if (label) return readOnly('String', label.value);
  const left = leftOfDot(program, b, owner, target, script);
  if ('value' in left) return undefined;
  if ('native' in left) return (now) => nativeStaticPlace(now, left.native, target.name, target.loc);
  if ('sobject' in left) {
    let held: ReturnType<typeof sobjectTypeMember> | undefined;
    return (now) => {
      const { type, value } = (held ??= sobjectTypeMember(now, left.sobject, target.name, target.loc));
      return readOnly(type, value)();
    };
  }
  const access = optionalAccess(staticMember(left.cls, target.name));
  if (!access) throw new NotImplementedError(`static member '${left.cls.name}.${target.name}'`, target.loc);
  return (now, f) => {
    ready(now, left.cls);
    access.prepare?.(now);
    return accessPlace(now, f, access);
  };
}

function indexPlace(b: Build, e: A.IndexExpr, loc: A.Loc): (rt: Run, f: Frame) => Place {
  const list = compileExpr(b, e.target);
  const index = compileExpr(b, e.index);
  const get = instanceCall('get', 1, e.loc);
  const set = instanceCall('set', 2, e.loc);
  return (rt, f) => {
    const on = list(rt, f);
    const at = index(rt, f);
    if (on === null) return nullAt(rt, loc);
    rt.at(loc);
    const element = on.t === 'Ref' ? on.v.type.args[0] : undefined;
    return {
      type: { name: element?.name ?? 'Object', args: [], loc: e.loc },
      get: () => {
        const v = get(rt, on, [at]);
        return v?.t === 'String' && !v.id && staticType(rt.program, e, f.owner, b, rt.scriptFrame) === 'Id' ? asId(v, idFromText) : v;
      },
      set: (v) => void set(rt, on, [at, v]),
    };
  };
}

const ONE = integer(1);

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
      rt.at(e.loc);
      const next = (f.locals[slot] = conv(rt.program, binary(op, old, ONE)));
      return prefix ? next : old;
    };
  }
  const placeAt = placeCode(b, e.target, e.loc);
  return (rt, f) => {
    const place = placeAt(rt, f);
    const old = place.get();
    rt.at(e.loc);
    const next = converter(place.type.name)(rt.program, binary(op, old, ONE));
    place.set(next);
    return prefix ? next : old;
  };
}
