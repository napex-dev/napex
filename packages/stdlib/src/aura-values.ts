// Apex values as a component receives and sends them: the JSON of an @AuraEnabled method's result and arguments (docs/explanation/design/preview.md). Not JSON.serialize's: not recorded.

import {
  Decimal,
  NotImplementedError,
  blobOf,
  boolean,
  decimal,
  double,
  formatDouble,
  formatType,
  gmtDatetime,
  idSuffix,
  integer,
  isoDate,
  isoTime,
  long,
  orderedFields,
  sobjectOf,
  string,
  temporalOf,
  type ApexObject,
  type ApexType,
  type NativeContext,
  type SObjectState,
  type Value,
} from '@napex/plugin-api';
import { parse } from './json-read.ts';
import { parseDecimal, typed, untyped } from './json-typed.ts';

export type AuraJson = null | boolean | number | string | AuraJson[] | { [key: string]: AuraJson };

const gap = (ctx: NativeContext, what: string): never => {
  throw new NotImplementedError(what, ctx.loc);
};

// ---------- To the component ----------

/**
 * A result: of a class only its @AuraEnabled members, of a record the fields that were set, a child list as an array;
 * null members and fields are left out, and there is no `attributes`.
 */
export function toAuraJson(ctx: NativeContext, v: Value, path = new Set<ApexObject>()): AuraJson {
  if (v === null) return null;
  switch (v.t) {
    case 'String':
    case 'Boolean':
    case 'Integer':
      return v.v;
    case 'Long':
      return Number(v.v);
    case 'Decimal':
      return Number(v.v.toString());
    case 'Double':
      return Number.isFinite(v.v) ? Number(formatDouble(v.v)) : gap(ctx, 'a Double that is no number sent to a component');
  }
  if (blobOf(v)) return gap(ctx, 'a Blob sent to a component');
  const temporal = temporalOf(v);
  if (temporal) {
    if (temporal.kind === 'Date') return isoDate(temporal.key);
    if (temporal.kind === 'Time') return `${isoTime(temporal.key)}Z`;
    return `${gmtDatetime(temporal.key).replace(' ', 'T')}.${String(((temporal.key % 1000) + 1000) % 1000).padStart(3, '0')}Z`;
  }
  const obj = v.v;
  const constant = ctx.enumName(obj);
  if (constant !== undefined) return constant;
  if (path.has(obj)) return gap(ctx, 'an object that contains itself sent to a component');
  path.add(obj);
  try {
    const next = (x: Value) => toAuraJson(ctx, x, path);
    const s = sobjectOf(obj);
    if (s) return recordJson(ctx, s, next);
    const fields = ctx.userFields(obj);
    if (fields) {
      const out: { [key: string]: AuraJson } = {};
      for (const f of fields) {
        if (!f.auraEnabled) continue;
        if (f.transient) gap(ctx, `a transient @AuraEnabled member (${f.declaredBy}.${f.name}) sent to a component`);
        const value = next(f.get());
        if (value !== null) out[f.name] = value;
      }
      return out;
    }
    if (obj.type.name === 'List' || obj.type.name === 'Set') return elements(ctx, v).map(next);
    if (obj.type.name === 'Map') {
      return Object.fromEntries(
        elements(ctx, ctx.call(v, 'keySet', [])).map((k) => {
          if (k === null || (k.t === 'Ref' && ctx.enumName(k.v) === undefined)) return gap(ctx, `a Map with ${formatType(obj.type)} keys sent to a component`);
          return [ctx.toString(k), next(ctx.call(v, 'get', [k]))];
        }),
      );
    }
    return gap(ctx, `a ${formatType(obj.type)} sent to a component`);
  } finally {
    path.delete(obj);
  }
}

function recordJson(ctx: NativeContext, s: SObjectState, next: (v: Value) => AuraJson): AuraJson {
  const out: { [key: string]: AuraJson } = {};
  for (const slot of [...orderedFields(s), ...s.parents.values()]) {
    const value = next(slot.value);
    if (value !== null) out[slot.name] = value;
  }
  for (const slot of s.children.values()) {
    const rows = slot.value === null ? [] : elements(ctx, slot.value);
    if (rows.length) out[slot.name] = rows.map(next);
  }
  return out;
}

/** Elements of a List or Set, in iteration order. */
function elements(ctx: NativeContext, v: Value): Value[] {
  const out: Value[] = [];
  const it = ctx.call(v, 'iterator', []);
  while ((ctx.call(it, 'hasNext', []) as { v: boolean }).v) out.push(ctx.call(it, 'next', []));
  return out;
}

// ---------- From the component ----------

const INT_MAX = 2 ** 31;

/** An argument, or a part of one, as the declared type. What the org would do with a value of another shape is a Gap. */
export function fromAuraJson(ctx: NativeContext, json: AuraJson | undefined, type: ApexType, at: string): Value {
  if (json === null || json === undefined) return null;
  const name = type.name.toLowerCase().replace(/^system\./, '');
  const mismatch = (): never => gap(ctx, `what the org does with ${Array.isArray(json) ? 'an array' : `a ${typeof json}`} passed as ${formatType(type)} (${at})`);
  const read = (value: AuraJson, as: ApexType): Value => typed(ctx, parse(ctx, string(JSON.stringify(value)), true), as, false);
  switch (name) {
    case 'string':
      return typeof json === 'string' ? string(json) : mismatch();
    case 'id':
      if (typeof json !== 'string' || !/^([a-zA-Z0-9]{15}|[a-zA-Z0-9]{18})$/.test(json)) return gap(ctx, `what the org does with ${JSON.stringify(json)} passed as Id (${at})`);
      return string(json.length === 15 ? json + idSuffix(json) : json);
    case 'boolean':
      return typeof json === 'boolean' ? boolean(json) : mismatch();
    case 'integer':
      return typeof json === 'number' && Number.isInteger(json) && json >= -INT_MAX && json < INT_MAX ? integer(json) : mismatch();
    case 'long':
      return typeof json === 'number' && Number.isSafeInteger(json) ? long(BigInt(json)) : mismatch();
    case 'decimal':
      return typeof json === 'number' ? decimal(String(json).includes('e') ? parseDecimal(String(json)) : Decimal.parse(String(json))) : mismatch();
    case 'double':
      return typeof json === 'number' ? double(json) : mismatch();
    case 'date':
    case 'datetime':
    case 'time':
      return typeof json === 'string' ? read(json, type) : mismatch();
    case 'object':
      return untyped(ctx, parse(ctx, string(JSON.stringify(json))));
    case 'list':
    case 'set': {
      if (!Array.isArray(json)) return mismatch();
      const out = ctx.construct(type, []);
      json.forEach((x, i) => ctx.call(out, 'add', [fromAuraJson(ctx, x, type.args[0]!, `${at}[${i}]`)]));
      return out;
    }
    case 'map': {
      if (typeof json !== 'object' || Array.isArray(json) || !['string', 'id'].includes((type.args[0]?.name ?? '').toLowerCase())) return mismatch();
      const out = ctx.construct(type, []);
      for (const [k, x] of Object.entries(json)) ctx.call(out, 'put', [string(k), fromAuraJson(ctx, x, type.args[1]!, `${at}.${k}`)]);
      return out;
    }
  }
  if (name === 'sobject' || ctx.sobject(type.name)) return typeof json === 'object' && !Array.isArray(json) ? read(json, type) : mismatch();
  if (typeof json === 'string') return ctx.userEnumValue(type.name, json) ?? mismatch();
  if (ctx.blankObject(type) === null || typeof json !== 'object' || Array.isArray(json)) return mismatch();
  // The class's initializers and no-argument constructor run first; the members passed are set over what they leave.
  const construction = ctx.construction?.(type) ?? 'impossible';
  if (construction === 'impossible') gap(ctx, `an argument of ${type.name}, a class without a no-argument constructor`);
  if (construction === 'runsCode') ctx.warn(`how the org builds an argument of ${type.name}, a class with a constructor or field initializers, is not recorded: the preview runs both, then sets the members passed`);
  const made = ctx.construct(type, []);
  if (made?.t !== 'Ref') return mismatch();
  const fields = ctx.userFields(made.v)!;
  // A member without @AuraEnabled, and a key that names none, is left out.
  for (const [k, x] of Object.entries(json)) {
    const f = fields.find((field) => field.auraEnabled && field.name.toLowerCase() === k.toLowerCase());
    if (f) f.set(fromAuraJson(ctx, x, f.type, `${at}.${k}`));
  }
  return made;
}
