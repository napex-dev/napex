// The one ordering of SOQL: how two values of each kind compare, the key a value sorts by, and rows sorted by ORDER BY (cases soql/018, 130, 214, tests/Tst_S83IdOrder).

import { Decimal, NotImplementedError, findField, string, temporalOf, type Query, type SObjectDescribe, type Value } from '@napex/apex-model';
import { number } from '@napex/apex-values';
import { idOf } from '../soql/ids.ts';
import type { Order } from '../querier.ts';

export function compare(a: Value, b: Value): number | undefined {
  if (a === null || b === null) return undefined;
  const c = compareKnown(a, b);
  if (c === undefined) throw new NotImplementedError(`comparing ${a.t === 'Ref' ? a.v.type.name : a.t} with ${b.t === 'Ref' ? b.v.type.name : b.t} in SOQL`);
  return c;
}

function compareKnown(a: Exclude<Value, null>, b: Exclude<Value, null>): number | undefined {
  if (a.t === 'String' && b.t === 'String') {
    const x = a.v.toLowerCase();
    const y = b.v.toLowerCase();
    return x < y ? -1 : x > y ? 1 : 0;
  }
  const ta = temporalOf(a);
  const tb = temporalOf(b);
  if (ta && tb) return ta.kind === tb.kind ? Math.sign(ta.kind === 'Datetime' ? Math.floor(ta.key / 1000) - Math.floor(tb.key / 1000) : ta.key - tb.key) : undefined;
  if ((a.t === 'Decimal' && b.t === 'Double') || (a.t === 'Double' && b.t === 'Decimal')) {
    const exact = (v: typeof a) => (v.t === 'Decimal' ? v.v : Decimal.fromDouble((v as { v: number }).v));
    const [m, n] = Decimal.align(exact(a), exact(b));
    return m < n ? -1 : m > n ? 1 : 0;
  }
  const x = number(a);
  const y = number(b);
  if (x !== undefined && y !== undefined) return x < y ? -1 : x > y ? 1 : 0;
  if (a.t === 'Boolean' && b.t === 'Boolean') return Number(a.v) - Number(b.v);
  return undefined;
}

function orderCompare(a: Value, b: Value, desc: boolean, nullsLast: boolean): number {
  if (a === null || b === null) {
    if (a === b) return 0;
    return (a === null ? -1 : 1) * (nullsLast ? -1 : 1);
  }
  const c = compare(a, b) ?? 0;
  return desc ? -c : c;
}

export function sortedBy<T>(items: readonly T[], orders: readonly Order[], keyOf: (item: T, order: Order) => Value): T[] {
  const keyed = items.map((item) => ({ item, keys: orders.map((o) => keyOf(item, o)) }));
  keyed.sort((a, b) => {
    for (const [i, o] of orders.entries()) {
      const c = orderCompare(a.keys[i]!, b.keys[i]!, o.desc, o.nullsLast);
      if (c) return c;
    }
    return 0;
  });
  return keyed.map((k) => k.item);
}

export const page = <T>(rows: T[], { offset = 0, limit }: Pick<Query, 'offset' | 'limit'>): T[] => rows.slice(offset, limit === undefined ? undefined : offset + limit);

export function idOrderKey(v: Value): Value {
  return v?.t === 'String' ? string(Array.from(v.v, (c) => c.charCodeAt(0).toString(16).padStart(4, '0')).join('')) : v;
}

export function idBound(v: Value): Value {
  const full = idOf(v, false);
  return idOrderKey(full === null ? v : string(full));
}

export function picklistKey(d: SObjectDescribe, path: readonly string[], v: Value): Value {
  const f = path.length === 1 ? findField(d, path[0]!) : undefined;
  if (f?.name === 'Field' && d.name.endsWith('History')) throw new NotImplementedError(`ORDER BY ${d.name}.Field`);
  const picklist = f?.type === 'picklist' ? f.picklist : undefined;
  if (!picklist || v?.t !== 'String') return v;
  const values = picklist.map((p) => p.value);
  if (f?.name === 'RowCause' && /Share$/.test(d.name) && values.indexOf('Owner') >= 0 && values.indexOf('Manual') > values.indexOf('Owner')) values.splice(values.indexOf('Owner'), 0, ...values.splice(values.indexOf('Manual'), 1));
  const at = values.indexOf(v.v);
  const unlisted = [...v.v].map((c) => c.codePointAt(0)!.toString(16).padStart(6, '0')).join('');
  return string(at < 0 ? `1${unlisted}` : `0${String(at).padStart(8, '0')}`);
}
