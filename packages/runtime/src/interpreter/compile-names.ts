// Interpreter: compiling reads — names, dotted names, `xs[i]`, and the links of a chain that `?.` or a null parent record cuts short.

import type * as A from '@napex/parser';
import { NotImplementedError, findField, findRelationship, idFromText, readFieldAsSource, readParent, sobjectOf, string, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { compileExpr, type Interpreter } from '../interpreter.ts';
import { instanceCall } from './call-sites.ts';
import { pastGaps } from './census.ts';
import { callCode } from './compile-calls.ts';
import { CUT, NO_PARENT, linked, nullAt, type Build, type Code } from './compiled.ts';
import { after, before, chainProbe, probeOf, type Probe } from './probes.ts';
import { instanceMember, labelValue, leftOfDot, memberAccess, sobjectTypeMember, staticAccess, storageKey, type InstanceMember } from './names.ts';
import { ready } from './objects.ts';
import { memberPlace, nativeStaticPlace } from './places.ts';
import { readProperty } from './properties.ts';
import { staticType } from './static-types.ts';
import type { UserClass } from '@napex/types';
import type { ClassInfo } from './world.ts';

type Held = Exclude<Value, null>;

/** An unqualified name. `loc`: where an error in reading it is; the name itself, or the dot it is the left side of. */
export function nameCode(b: Build, name: string, loc: A.Loc): Code {
  const local = b.names.lookup(name);
  if (local) {
    const { slot } = local;
    return (_, f) => f.locals[slot]!;
  }
  const access = linked(b, (rt, f) => {
    const found = memberAccess(rt, b, f.owner, name);
    if (!found) throw new NotImplementedError(`variable '${name}'`, loc);
    return found;
  });
  return (rt, f) => {
    rt.here = loc;
    return access(rt, f).read(rt, f);
  };
}

/** Whether the source alone tells that a dotted chain starts with a value: a local, or anything but a name. */
export function startsWithValue(b: Build, e: A.Expr): boolean {
  while (e.kind === 'Dot') e = e.target;
  return e.kind !== 'Name' || !!b.names.lookup(e.name);
}

/** Whether `e` is `this.p` inside p's own accessor, which reads its storage, as the bare name does (case objects/040). */
export const isOwnStorage = (b: Build, e: A.DotExpr): boolean => e.target.kind === 'This' && b.accessor === e.name.toLowerCase();

/** `left.name`. `keep`: the next link of the chain is told why the value is null (CUT, NO_PARENT). */
export function dotCode(b: Build, e: A.DotExpr, keep: boolean): Code {
  const hit = chainProbe(b, e);
  if (isOwnStorage(b, e)) return after(nameCode(b, e.name, e.loc), hit);
  const onValue = valueDot(b, e, keep, hit);
  if (startsWithValue(b, e)) return onValue;
  const code = linked(b, (rt, f) => {
    const onType = staticDot(rt, b, f.owner, e);
    return onType ? after(onType, hit) : onValue;
  });
  return (rt, f) => {
    rt.here = e.loc;
    return code(rt, f)(rt, f);
  };
}

/** A dot whose left side is a type, or a custom label; undefined when its left side is a value. */
function staticDot(rt: Interpreter, b: Build, owner: UserClass | undefined, e: A.DotExpr): Code | undefined {
  const label = labelValue(rt, b, owner, e);
  if (label) return () => label.value;
  const left = leftOfDot(rt, b, owner, e.target);
  if ('value' in left) return undefined;
  if ('cls' in left) {
    const { cls } = left;
    const member = staticAccess(cls, e.name);
    if (!member) {
      ready(rt, cls);
      throw new NotImplementedError(`static member '${cls.name}.${e.name}'`, e.loc);
    }
    return (now, f) => {
      now.here = e.loc;
      ready(now, cls);
      return member.read(now, f);
    };
  }
  if ('native' in left) {
    return (now) => {
      now.here = e.loc;
      return nativeStaticPlace(now, left.native, e.name, e.loc).get();
    };
  }
  const { value } = sobjectTypeMember(rt, left.sobject, e.name, e.loc);
  return () => value;
}

function valueDot(b: Build, e: A.DotExpr, keep: boolean, hit: Probe | undefined): Code {
  const left = leftCode(b, e.target, e.loc);
  // Coverage: the member's line runs once there is something to read it from.
  const read = before(memberReader(e.name, e.loc, !!b.marks), hit);
  const cut = keep ? CUT : null;
  const noParent = keep ? NO_PARENT : null;
  return (rt, f) => {
    const v = left(rt, f);
    if (v === null) return e.safe ? cut : nullAt(rt, e.loc);
    if (v === CUT) return cut;
    if (v === NO_PARENT) return e.safe ? cut : noParent;
    rt.here = e.loc;
    const out = read(rt, v);
    return out === NO_PARENT ? noParent : out;
  };
}

/** The value left of a dot, as a link. A name or a dotted name on the left meets its errors as part of the whole chain (docs/explanation/design/tests.md). */
export function leftCode(b: Build, e: A.Expr, loc: A.Loc): Code {
  if (e.kind === 'Name') return after(nameCode(b, e.name, loc), probeOf(b, e));
  if (e.kind === 'Dot') return dotCode(b, e, true);
  return linkCode(b, e);
}

/** An expression a method is called on, or left of a dot, as a link: it tells why it is null. */
export function linkCode(b: Build, e: A.Expr): Code {
  if (e.kind !== 'Dot' && e.kind !== 'Call') return compileExpr(b, e);
  const code = e.kind === 'Dot' ? dotCode(b, e, true) : callCode(b, e, true);
  return b.census ? pastGaps(code, e) : code;
}

/** `value.name`, remembering the last class or object read from. NO_PARENT for a null parent record. `counted`: a coverage run's code. */
export function memberReader(name: string, loc: A.Loc, counted: boolean): (rt: Interpreter, v: Held) => Value {
  const key = name.toLowerCase();
  let info: ClassInfo | undefined;
  /** The storage key of a member that has no accessor of its own; else the property. */
  let stored: string | undefined;
  let member: InstanceMember | undefined;
  let describe: SObjectDescribe | undefined;
  let field: ReturnType<typeof findField>;
  let lookup: ReturnType<typeof findRelationship>;
  return (rt, v) => {
    if (v.t === 'Ref') {
      const obj = v.v;
      if (obj.user !== undefined) {
        if (obj.user !== info || info!.world !== rt.world) {
          const now = obj.user as ClassInfo;
          const found = now.world === rt.world ? instanceMember(rt, now.cls, key) : undefined;
          if (!found) return viaPlace(rt, v, name, loc);
          info = now;
          member = found;
          // A coverage run reads an auto property through readProperty, which counts it.
          stored = found.decl.kind === 'Property' && (found.decl.getter?.body !== null || counted) ? undefined : storageKey(found, now.cls.name);
        }
        if (stored !== undefined) return obj.fields.get(stored) ?? null;
        return readProperty(rt, member!.decl as A.PropertyDecl, member!.owner, obj);
      }
      const s = sobjectOf(obj);
      if (s) {
        if (s.describe !== describe) {
          field = findField(s.describe, name);
          lookup = field ? undefined : findRelationship(s.describe, name);
          describe = s.describe;
        }
        if (field) return readFieldAsSource(s, field);
        if (lookup) return readParent(s, lookup) ?? NO_PARENT;
      }
    }
    return viaPlace(rt, v, name, loc);
  };
}

function viaPlace(rt: Interpreter, v: Held, name: string, loc: A.Loc): Value {
  const place = memberPlace(rt, v, name, loc);
  return place.get() ?? (place.parent ? NO_PARENT : null);
}

/** `xs[i]` reads through `get(i)` (docs/explanation/design/language.md). */
export function indexCode(b: Build, e: A.IndexExpr): Code {
  const list = compileExpr(b, e.target);
  const index = compileExpr(b, e.index);
  const get = instanceCall('get', 1, e.loc);
  const declared = linked(b, (rt, f) => staticType(rt, e, f.owner, b));
  return (rt, f) => {
    const on = list(rt, f);
    const at = index(rt, f);
    if (on === null) return nullAt(rt, e.loc);
    rt.here = e.loc;
    const v = get(rt, on, [at]);
    // A List<String> read as a List<Id> gives the 18-character Id of the text it holds (cases types/150, 151).
    if (v !== null && v.t === 'String' && on.t === 'Ref' && on.v.type.args[0]?.name === 'String' && declared(rt, f) === 'Id') return string(idFromText(v.v));
    return v;
  };
}
