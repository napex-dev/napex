// The hash table behind Set and Map (cases collections/014-023): Apex equality, insertion order, equals-based lookup.

import { holdsNaN, spelledOut, type NativeContext, type Value } from '@napex/apex-model';

type Text = Extract<Value, { t: 'String' }>;

const sameSpelledOut = (a: Text, b: Text): boolean => (a.short || b.short ? (spelledOut(a) as Text).v === (spelledOut(b) as Text).v : false);

export function sameValue(ctx: Pick<NativeContext, 'equals'>, a: Value, b: Value): boolean {
  if (a === null || b === null) return a === b;
  if (a.t === 'String' && b.t === 'String') return a.v === b.v || sameSpelledOut(a, b);
  if (holdsNaN(a) || holdsNaN(b)) return holdsNaN(a) && holdsNaN(b);
  if (a.t === 'Decimal' && b.t === 'Decimal') return a.v.unscaled === b.v.unscaled && a.v.scale === b.v.scale;
  if (a.t === 'Ref' && b.t === 'Ref' && a.v === b.v) return true;
  return ctx.equals(a, b);
}

interface Entry {
  key: Value;
  value: Value;
  hash: number;
}

export class HashStore {
  private readonly buckets = new Map<number, Entry[]>();
  private readonly order = new Set<Entry>();
  mod = 0;

  get size(): number {
    return this.order.size;
  }

  entries(): Entry[] {
    return [...this.order];
  }

  visit(each: (e: Entry) => void): void {
    for (const e of this.order) each(e);
  }

  find(ctx: NativeContext, key: Value): Entry | undefined {
    return this.lookup(ctx, key, this.hashOf(ctx, key));
  }

  private lookup(ctx: NativeContext, key: Value, hash: number): Entry | undefined {
    return this.buckets.get(hash)?.find((e) => this.matches(ctx, key, e.key));
  }

  protected hashOf(ctx: NativeContext, key: Value): number {
    return ctx.hashCode(spelledOut(key));
  }

  protected matches(ctx: NativeContext, key: Value, held: Value): boolean {
    return sameValue(ctx, key, held);
  }

  put(ctx: NativeContext, key: Value, value: Value): Value | undefined {
    const hash = this.hashOf(ctx, key);
    const found = this.lookup(ctx, key, hash);
    if (found) {
      const old = found.value;
      found.value = value;
      return old;
    }
    const entry: Entry = { key, value, hash };
    this.buckets.set(hash, [...(this.buckets.get(hash) ?? []), entry]);
    this.order.add(entry);
    this.mod++;
    return undefined;
  }

  remove(ctx: NativeContext, key: Value): Entry | undefined {
    const found = this.find(ctx, key);
    if (!found) return undefined;
    const rest = this.buckets.get(found.hash)!.filter((e) => e !== found);
    if (rest.length) this.buckets.set(found.hash, rest);
    else this.buckets.delete(found.hash);
    this.order.delete(found);
    this.mod++;
    return found;
  }

  clear(): void {
    this.buckets.clear();
    this.order.clear();
    this.mod++;
  }
}
