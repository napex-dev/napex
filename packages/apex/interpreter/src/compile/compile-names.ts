// Interpreter: compiling reads — names, dotted names, `xs[i]`, and the links of a chain that `?.` or a null parent record cuts short.

import { coerce, isNumber } from '../operators/ops.ts';
import type { Run, Code, Probe } from '../run/run.ts';
import type * as A from '@napex/apex-parser';
import { NotImplementedError, boolean, findField, findRelationship, asId, asString, idFromText, isIdText, toId, readFieldAsSource, readParent, sobjectOf, type SObjectDescribe, type Value } from '@napex/apex-model';
import { compileExpr } from './compile.ts';
import { instanceCall } from './call-sites.ts';
import { pastGaps } from '../run/past-gap.ts';
import { callCode } from './compile-calls.ts';
import { CUT, NO_PARENT, linked, nullAt } from './compiled.ts';
import type { Build, CodeFrame } from '../program/scope.ts';
import { after, before, chainProbe, probeOf } from '../coverage/probes.ts';
import { instanceMember, labelValue, leftOfDot, storageKey, type InstanceMember, memberNamed, staticMember } from '../program/names.ts';
import { sobjectTypeMember, memberPlace, nativeStaticPlace } from '../calls/places.ts';
import { ready, readProperty, accessOf, optionalAccess } from '../calls/members.ts';
import { foundNoRow } from '../types/typing.ts';
import { staticType } from '../types/static-types.ts';
import type { UserClass } from '@napex/apex-type-checker';
import type { ClassInfo } from '../program/world.ts';
import { Program } from '../program/program.ts';

type Held = Exclude<Value, null>;

export function nameCode(b: Build, name: string, loc: A.Loc): Code {
  const local = b.names.lookup(name);
  if (local) {
    const { slot } = local;
    return (_, f) => f.locals[slot]!;
  }
  const access = linked(b, (program, owner, script) => {
    const found = memberNamed(program, b, owner, name, script);
    if (!found) throw new NotImplementedError(`variable '${name}'`, loc);
    return accessOf(found);
  });
  return (rt, f) => {
    rt.at(loc);
    return access(rt, f).read(rt, f);
  };
}

export function startsWithValue(b: Build, e: A.Expr): boolean {
  while (e.kind === 'Dot') e = e.target;
  return e.kind !== 'Name' || !!b.names.lookup(e.name);
}

export const isOwnStorage = (b: Build, e: A.DotExpr): boolean => e.target.kind === 'This' && b.accessor === e.name.toLowerCase();

export function dotCode(b: Build, e: A.DotExpr, keep: boolean): Code {
  const hit = chainProbe(b, e);
  if (isOwnStorage(b, e)) return after(nameCode(b, e.name, e.loc), hit);
  const onValue = valueDot(b, e, keep, hit);
  if (startsWithValue(b, e)) return onValue;
  const code = linked(b, (program, owner, script) => {
    const onType = staticDot(program, b, owner, e, script);
    return onType ? after(onType, hit) : onValue;
  });
  return (rt, f) => {
    rt.at(e.loc);
    return code(rt, f)(rt, f);
  };
}

function staticDot(program: Program, b: Build, owner: UserClass | undefined, e: A.DotExpr, script: CodeFrame | undefined): Code | undefined {
  const label = labelValue(program, b, owner, e, script);
  if (label) return () => label.value;
  const left = leftOfDot(program, b, owner, e, script);
  if ('value' in left) return undefined;
  if ('cls' in left) {
    const { cls } = left;
    const member = optionalAccess(staticMember(cls, e.name));
    if (!member) {
      return (now) => {
        ready(now, cls);
        throw new NotImplementedError(`static member '${cls.name}.${e.name}'`, e.loc);
      };
    }
    return (now, f) => {
      now.at(e.loc);
      ready(now, cls);
      return member.read(now, f);
    };
  }
  if ('native' in left) {
    return (now) => {
      now.at(e.loc);
      return nativeStaticPlace(now, left.native, e.name, e.loc).get();
    };
  }
  let held: Value | undefined;
  return (now) => (held === undefined ? (held = sobjectTypeMember(now, left.sobject, e.name, e.loc).value) : held);
}

function valueDot(b: Build, e: A.DotExpr, keep: boolean, hit: Probe | undefined): Code {
  const left = leftCode(b, e.target, e.loc);
  const read = before(memberReader(e.name, e.loc, !!b.marks), hit);
  const cut = keep ? CUT : null;
  const noParent = keep ? NO_PARENT : null;
  const typed = linked(b, (program, owner, script) => staticType(program, e, owner, b, script));
  const nameCheckbox = e.name.toLowerCase() === 'isactive';
  const unchecked = (type: string | undefined): boolean => type === 'Boolean' || (type === undefined && nameCheckbox);
  return (rt, f) => {
    const v = left(rt, f);
    if (v === null) return e.safe ? cut : nullAt(rt, e.loc);
    if (v === CUT || (e.safe && foundNoRow(v))) return cut;
    if (v === NO_PARENT) return e.safe ? cut : !keep && unchecked(typed(rt, f)) ? boolean(false) : noParent;
    rt.at(e.loc);
    const out = read(rt, v);
    return out === NO_PARENT ? noParent : out;
  };
}

export function leftCode(b: Build, e: A.Expr, loc: A.Loc): Code {
  if (e.kind === 'Name') return after(nameCode(b, e.name, loc), probeOf(b, e));
  if (e.kind === 'Dot') return dotCode(b, e, true);
  return linkCode(b, e);
}

export function linkCode(b: Build, e: A.Expr): Code {
  if (e.kind !== 'Dot' && e.kind !== 'Call') return compileExpr(b, e);
  const code = e.kind === 'Dot' ? dotCode(b, e, true) : callCode(b, e, true);
  return b.census ? pastGaps(code, e) : code;
}

function memberReader(name: string, loc: A.Loc, counted: boolean): (rt: Run, v: Held) => Value {
  const key = name.toLowerCase();
  let info: ClassInfo | undefined;
  let stored: string | undefined;
  let member: InstanceMember | undefined;
  let describe: SObjectDescribe | undefined;
  let field: ReturnType<typeof findField>;
  let lookup: ReturnType<typeof findRelationship>;
  return (rt, v) => {
    if (v.t === 'Ref') {
      const obj = v.v;
      if (obj.user !== undefined) {
        if (obj.user !== info || info!.world !== rt.program.world) {
          const now = obj.user as ClassInfo;
          const found = now.world === rt.program.world ? instanceMember(rt.program, now.cls, key) : undefined;
          if (!found) return viaPlace(rt, v, name, loc);
          info = now;
          member = found;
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

function viaPlace(rt: Run, v: Held, name: string, loc: A.Loc): Value {
  const place = memberPlace(rt, v, name, loc);
  return place.get() ?? (place.parent ? NO_PARENT : null);
}

export function readingId(b: Build, code: Code, ...typedBy: A.Expr[]): Code {
  const typed = linked(b, (program, owner, script) => {
    const types = typedBy.map((e) => staticType(program, e, owner, b, script));
    return types.includes('Id') ? 'Id' : types[0];
  });
  return (rt, f) => {
    const v = code(rt, f);
    if (isNumber(v)) return coerce(v, typed(rt, f) ?? '');
    return v?.t === 'String' && !v.id && typed(rt, f) === 'Id' ? asId(v, idFromText) : v;
  };
}

export function conditionalCode(b: Build, code: Code, then: A.Expr, otherwise: A.Expr): Code {
  const typed = linked(b, (program, owner, script) => {
    const [first, second] = [then, otherwise].map((e) => staticType(program, e, owner, b, script));
    if (first !== undefined || (then.kind === 'Literal' && then.type === 'Null')) return first ?? second;
    return second === 'Id' ? 'unknown' : undefined;
  });
  return (rt, f) => {
    const v = code(rt, f);
    if (v?.t !== 'String') return v;
    const type = typed(rt, f);
    if (type === 'unknown' && !v.id && !isIdText(v.v)) throw new NotImplementedError('a ternary of a text that is no Id and an Id, its first branch of unknown static type', then.loc);
    if (type === 'Id') return toId(v);
    return type === 'String' ? asString(v) : v;
  };
}

export function indexCode(b: Build, e: A.IndexExpr): Code {
  const list = compileExpr(b, e.target);
  const index = compileExpr(b, e.index);
  const get = instanceCall('get', 1, e.loc);
  return readingId(b, (rt, f) => {
    const on = list(rt, f);
    const at = index(rt, f);
    if (on === null) return nullAt(rt, e.loc);
    rt.at(e.loc);
    return get(rt, on, [at]);
  }, e);
}
