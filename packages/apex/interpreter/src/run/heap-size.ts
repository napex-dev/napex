// Interpreter: the approximate heap size of the values a run can reach, with sizes measured in an org (cases limits/025, limits/026).

import { HEAP_BYTES, NotImplementedError, enumConstant, holdsNaN, sobjectOf, temporalOf, type ApexObject, type Decimal, type SObjectState, type Value } from '@napex/apex-model';
import type { Frame } from '../program/scope.ts';

const INTEGER = 8;
const LONG = 12;
const DOUBLE = 12;
const BOOLEAN = 5;
const DECIMAL = 28;
const WIDE_DECIMAL = 72;
const DATETIME = 56;
const DATE_OR_TIME = 4;
const UNMEASURED = 24;
const IN_RECORD = { small: 4, decimal: 36, datetime: 100 };
const FIRST_WIDE_DECIMAL = 10n ** 18n;

export interface HeapRoots {
  readonly frames: Iterable<Frame>;
  readonly statics: Iterable<ReadonlyMap<string, Value>>;
}

export type SizeHook = (self: ApexObject, held: (v: Value) => void) => number;

const wide = (d: Decimal): boolean => d.unscaled >= FIRST_WIDE_DECIMAL || d.unscaled <= -FIRST_WIDE_DECIMAL;

function readable(read: () => number): number {
  try {
    return read();
  } catch (err) {
    if (err instanceof NotImplementedError) return 0;
    throw err;
  }
}

export class HeapWalk {
  private readonly hookOf: (obj: ApexObject) => SizeHook | undefined;
  private readonly seen = new Set<object>();
  private readonly pending: ApexObject[] = [];
  private bytes = 0;

  constructor(hookOf: (obj: ApexObject) => SizeHook | undefined) {
    this.hookOf = hookOf;
  }

  readonly hold = (v: Value | undefined): void => {
    if (v === null || v === undefined) return;
    if (v.t === 'Boolean' || v.t === 'Integer') {
      this.bytes += v.t === 'Boolean' ? BOOLEAN : INTEGER;
      return;
    }
    const held = v.t === 'Ref' ? v.v : v;
    if (this.seen.has(held)) return;
    this.seen.add(held);
    if (v.t === 'Ref') this.pending.push(v.v);
    else this.bytes += scalar(v);
  };

  holdObject(obj: ApexObject | undefined): void {
    if (obj) this.hold({ t: 'Ref', v: obj });
  }

  size(): number {
    for (let obj = this.pending.pop(); obj; obj = this.pending.pop()) {
      const own = this.own(obj);
      this.bytes += own;
    }
    return this.bytes;
  }

  private own(obj: ApexObject): number {
    if (obj.user !== undefined) return this.ofUserClass(obj);
    const record = sobjectOf(obj);
    if (record) return this.record(record);
    const temporal = temporalOf({ t: 'Ref', v: obj });
    if (temporal) return temporal.kind === 'Datetime' ? DATETIME : DATE_OR_TIME;
    return enumConstant(obj) ? 0 : (this.hookOf(obj)?.(obj, this.hold) ?? UNMEASURED);
  }

  private ofUserClass(obj: ApexObject): number {
    if (enumConstant(obj)) return 0;
    for (const v of obj.fields.values()) this.hold(v);
    return HEAP_BYTES.object + obj.fields.size * HEAP_BYTES.reference + (obj.native === undefined ? 0 : (this.hookOf(obj)?.(obj, this.hold) ?? 0));
  }

  private record(s: SObjectState): number {
    let bytes = HEAP_BYTES.object;
    for (const { name, value } of s.fields.values()) if (value !== null || !s.queried) bytes += HEAP_BYTES.reference + name.length + this.inRecord(value, !!s.queried);
    for (const related of [s.parents, s.children]) {
      for (const { name, value } of related.values()) {
        bytes += HEAP_BYTES.reference + name.length;
        this.hold(value);
      }
    }
    return bytes;
  }

  private inRecord(v: Value, queried: boolean): number {
    if (v === null) return 0;
    if (v.t === 'String') return this.seen.has(v) ? 0 : readable(() => v.v.length);
    if (v.t === 'Decimal' || v.t === 'Double') return IN_RECORD.decimal;
    if (v.t !== 'Ref') return IN_RECORD.small;
    const temporal = temporalOf(v);
    if (temporal) return temporal.kind === 'Datetime' && !queried ? IN_RECORD.datetime : IN_RECORD.small;
    this.hold(v);
    return 0;
  }
}

type Shared = Exclude<Value, null | { t: 'Ref' | 'Boolean' | 'Integer' }>;

function scalar(v: Shared): number {
  switch (v.t) {
    case 'String':
      return readable(() => v.v.length);
    case 'Decimal':
      return !holdsNaN(v) && wide(v.v) ? WIDE_DECIMAL : DECIMAL;
    case 'Long':
      return LONG;
    case 'Double':
      return DOUBLE;
  }
}

export function heapSize(hookOf: (obj: ApexObject) => SizeHook | undefined, { frames, statics }: HeapRoots): number {
  const walk = new HeapWalk(hookOf);
  for (const f of frames) {
    walk.holdObject(f.self);
    for (const v of f.locals) walk.hold(v);
  }
  for (const held of statics) for (const v of held.values()) walk.hold(v);
  return walk.size();
}
