// Interpreter: properties — reading and writing a property through its accessors, or its storage where an accessor has no body.

import type * as A from '@napex/parser';
import { NotImplementedError, type ApexObject, type Value } from '@napex/plugin-api';
import type { UserClass } from '@napex/types';
import { fieldKey, type Interpreter } from '../interpreter.ts';
import { accessorBody, localsFor, runFrame } from './bodies.ts';
import { converter } from './convert.ts';
import { statics } from './objects.ts';

const frameName = (prop: A.PropertyDecl, cls: UserClass): string => `Class.${cls.name}.__sfdc_${prop.name}`;

/** Where the property's value is kept: in the object, or in the class's statics when `self` is undefined. */
function storage(rt: Interpreter, prop: A.PropertyDecl, cls: UserClass, self: ApexObject | undefined): [Map<string, Value>, string] {
  return self ? [self.fields, fieldKey(self, cls, prop.name)] : [statics(rt, cls), prop.name];
}

export function readProperty(rt: Interpreter, prop: A.PropertyDecl, cls: UserClass, self: ApexObject | undefined): Value {
  const [held, key] = storage(rt, prop, cls, self);
  if (!prop.getter) throw new NotImplementedError(`reading write-only property '${prop.name}'`, prop.loc);
  rt.hits?.property(prop);
  if (!prop.getter.body) return held.get(key) ?? null;
  const body = accessorBody(rt, prop, prop.getter);
  return converter(prop.type.name)(rt, runFrame(rt, body.run, localsFor(rt, body, []), cls, self, frameName(prop, cls)));
}

export function writeProperty(rt: Interpreter, prop: A.PropertyDecl, cls: UserClass, self: ApexObject | undefined, v: Value): void {
  const [held, key] = storage(rt, prop, cls, self);
  if (!prop.setter) throw new NotImplementedError(`assigning read-only property '${prop.name}'`, prop.loc);
  rt.hits?.property(prop);
  if (!prop.setter.body) return void held.set(key, v);
  const body = accessorBody(rt, prop, prop.setter);
  const locals = localsFor(rt, body, [null]);
  locals[0] = v;
  runFrame(rt, body.run, locals, cls, self, frameName(prop, cls));
}
