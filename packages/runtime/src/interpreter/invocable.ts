// Interpreter: invocable Apex, finding a class's @InvocableMethod and the @InvocableVariable shapes of its request and result classes, and calling it for a flow's Apex action.

import type * as A from '@napex/parser';
import { integer, long, type ApexObject, type ApexType, type InvocableAction, type InvocableParam, type SourceLoc, type Value } from '@napex/plugin-api';
import { isStatic, type UserClass } from '@napex/types';
import { members, type Interpreter } from '../interpreter.ts';
import { nativeContext } from './context.ts';
import { invoke } from './calls.ts';
import { ready, userFields } from './objects.ts';
import { apexType, lookupClass } from './typing.ts';

const hasAnnotation = (annotations: readonly A.Annotation[], name: string): boolean => annotations.some((a) => a.name.toLowerCase() === name);

/** The @InvocableVariable members of a class, in source order. */
function variablesOf(cls: UserClass): (A.FieldDecl | A.PropertyDecl)[] {
  return members(cls.decl).filter((m) => !isStatic(m) && hasAnnotation(m.annotations, 'invocablevariable'));
}

/** What one side of the method (its list element) is to a flow: the @InvocableVariable class it names, or the plain value it carries as `plain`. */
interface Side {
  cls: UserClass | undefined;
  params: InvocableParam[];
}

function sideOf(rt: Interpreter, owner: UserClass, type: A.TypeRef | null, plain: string): Side {
  const element = type?.args[0];
  if (!element) return { cls: undefined, params: [] };
  const cls = lookupClass(rt, element.name, owner);
  const vars = cls ? variablesOf(cls) : [];
  if (!cls || !vars.length) return { cls: undefined, params: [{ name: plain, type: apexType(rt, element, owner), required: false }] };
  return {
    cls,
    params: vars.map((v) => ({ name: v.name, type: apexType(rt, v.type, cls), required: v.annotations.find((a) => a.name.toLowerCase() === 'invocablevariable')?.params.required === 'true' })),
  };
}

/** A flow's Number is a Decimal; an input the method declares Integer or Long takes its whole part. */
function narrowed(v: Value, type: ApexType): Value {
  if (!v || v.t !== 'Decimal') return v;
  const whole = Math.trunc(v.v.toNumber());
  if (type.name.toLowerCase() === 'integer') return integer(whole);
  if (type.name.toLowerCase() === 'long') return long(BigInt(whole));
  return v;
}

/** A new object of a request class with its @InvocableVariable fields set from the named inputs. */
function requestObject(rt: Interpreter, cls: UserClass, loc: SourceLoc, inputs: ReadonlyMap<string, Value>): Value {
  const made = nativeContext(rt, loc).construct({ name: cls.name, args: [] }, []);
  const obj = (made as { v: ApexObject }).v;
  const names = new Set(variablesOf(cls).map((v) => v.name));
  for (const f of userFields(rt, obj) ?? []) if (names.has(f.name) && inputs.has(f.name)) f.set(narrowed(inputs.get(f.name)!, f.type));
  return made;
}

/** The result of one call: the outputs of one item of the returned list, by name. */
function resultOf(rt: Interpreter, side: Side, item: Value): Map<string, Value> {
  if (!side.cls) return new Map(side.params.map((p) => [p.name, item]));
  const out = new Map<string, Value>();
  const obj = item && item.t === 'Ref' ? item.v : undefined;
  const fields = obj ? userFields(rt, obj) ?? [] : [];
  for (const p of side.params) out.set(p.name, fields.find((f) => f.name === p.name)?.get() ?? null);
  return out;
}

/** The @InvocableMethod of the user class `className`, or undefined when the class or the method is missing. */
export function invocableOf(rt: Interpreter, className: string, loc: SourceLoc): InvocableAction | undefined {
  // A flow names a package's class `ns__Class`; the project holds it as `ns.Class`.
  const dotted = className.replace(/^([A-Za-z0-9]+)__(?=[A-Za-z])/, '$1.');
  const cls = lookupClass(rt, className, undefined) ?? lookupClass(rt, dotted, undefined);
  // A managed package's class that has only signatures runs as a stub (docs/explanation/design/project.md): the flow's action says it is invocable, it takes the
  // inputs, gives no outputs and the interview goes on. A fake with an @InvocableMethod replaces it, being a user class found above.
  if (!cls && dotted !== className && rt.natives.findClass(dotted)) return { inputs: [], outputs: [], call: (requests) => requests.map(() => new Map()) };
  const method = cls && [...cls.methods.values()].flat().find((m) => isStatic(m) && hasAnnotation(m.annotations, 'invocablemethod'));
  if (!cls || !method) return undefined;
  const param = method.params[0];
  const input = sideOf(rt, cls, param?.type ?? null, param?.name ?? 'input');
  const output = sideOf(rt, cls, method.returnType, 'output');
  return {
    inputs: input.params,
    outputs: output.params,
    call(requests) {
      ready(rt, cls);
      const ctx = nativeContext(rt, loc);
      const list = ctx.construct({ name: 'List', args: [apexType(rt, param!.type.args[0]!, cls)] }, []);
      for (const r of requests) ctx.call(list, 'add', [input.cls ? requestObject(rt, input.cls, loc, r) : narrowed(r.get(input.params[0]!.name) ?? null, input.params[0]!.type)]);
      const returned = invoke(rt, method, [list], cls);
      const items = (returned && returned.t === 'Ref' ? (returned.v.native as { items?: Value[] } | undefined)?.items : undefined) ?? [];
      return requests.map((_, i) => resultOf(rt, output, items[i] ?? null));
    },
  };
}
