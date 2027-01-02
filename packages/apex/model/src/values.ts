// The runtime value model: every Apex value at runtime is one of these, and Apex `null` is JS `null`.

import { NotImplementedError } from './gap.ts';

const LARGEST_EXPANDED_SCALE = 100_000;

export function expandable(places: number): number {
  if (places > LARGEST_EXPANDED_SCALE) throw new NotImplementedError(`arithmetic or plain text of a Decimal that spans more than ${LARGEST_EXPANDED_SCALE} places`);
  return places;
}

export function pow10(exponent: number): bigint {
  return 10n ** BigInt(expandable(exponent));
}

export class Decimal {
  readonly unscaled: bigint;
  readonly scale: number;

  constructor(unscaled: bigint, scale: number) {
    this.unscaled = unscaled;
    this.scale = scale;
  }

  static parse(text: string): Decimal {
    const m = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(text);
    if (!m) throw new Error(`bad decimal literal: ${text}`);
    const frac = m[3] ?? '';
    return new Decimal(BigInt(`${m[1]}${m[2] || '0'}${frac}`), frac.length);
  }

  static fromInt(v: bigint | number): Decimal {
    return new Decimal(BigInt(v), 0);
  }

  static align(a: Decimal, b: Decimal): [bigint, bigint, number] {
    const scale = Math.max(a.scale, b.scale);
    return [a.unscaled * pow10(scale - a.scale), b.unscaled * pow10(scale - b.scale), scale];
  }

  toString(): string {
    if (this.scale === 0) return this.unscaled.toString();
    if (this.scale < 0 || this.adjustedExponent() < -6) return this.scientific();
    const neg = this.unscaled < 0n;
    const digits = (neg ? -this.unscaled : this.unscaled).toString().padStart(this.scale + 1, '0');
    const cut = digits.length - this.scale;
    return `${neg ? '-' : ''}${digits.slice(0, cut)}.${digits.slice(cut)}`;
  }

  private adjustedExponent(): number {
    return (this.unscaled < 0n ? -this.unscaled : this.unscaled).toString().length - 1 - this.scale;
  }

  private scientific(): string {
    const neg = this.unscaled < 0n;
    const digits = (neg ? -this.unscaled : this.unscaled).toString();
    const exponent = digits.length - 1 - this.scale;
    const mantissa = digits.length > 1 ? `${digits[0]}.${digits.slice(1)}` : digits;
    return `${neg ? '-' : ''}${mantissa}E${exponent < 0 ? '-' : '+'}${Math.abs(exponent)}`;
  }

  static fromDouble(d: number): Decimal {
    if (!Number.isFinite(d)) throw new Error(`no Decimal for ${d}`);
    const m = /^(-?)(\d+)\.(\d+)(?:E(-?\d+))?$/.exec(formatDouble(d));
    if (!m) throw new Error(`unexpected Double format for ${d}`);
    const [, sign, int, frac, exp] = m as unknown as [string, string, string, string, string | undefined];
    const unscaled = BigInt(`${sign}${int}${frac}`);
    return new Decimal(unscaled, frac.length - Number(exp ?? 0));
  }

  toNumber(): number {
    return Number(this.toString());
  }
}

export interface ApexType {
  readonly name: string;
  readonly args: readonly ApexType[];
}

export interface ApexObject {
  readonly type: ApexType;
  readonly fields: Map<string, Value>;
  native?: unknown;
  user?: unknown;
  queryResult?: boolean;
}

export type Value =
  | null
  | { t: 'Integer'; v: number }
  | { t: 'Long'; v: bigint }
  | { t: 'Decimal'; v: Decimal }
  | { t: 'Double'; v: number }
  | { t: 'String'; v: string; id?: true; short?: true }
  | { t: 'Boolean'; v: boolean }
  | { t: 'Ref'; v: ApexObject };

export type ValueTag = Exclude<Value, null>['t'];

export function wholeOfDouble(d: number, bits: 32 | 64): bigint {
  if (Number.isNaN(d)) return 0n;
  const max = 2n ** BigInt(bits - 1);
  if (!Number.isFinite(d)) return d > 0 ? max - 1n : -max;
  const whole = BigInt(Math.trunc(d));
  return whole >= max ? max - 1n : whole < -max ? -max : whole;
}

export const integer = (v: number): Value => ({ t: 'Integer', v: v | 0 });
export const long = (v: bigint): Value => ({ t: 'Long', v: BigInt.asIntN(64, v) });
export const decimal = (v: Decimal): Value => ({ t: 'Decimal', v });
export const double = (v: number): Value => ({ t: 'Double', v });
export const string = (v: string): Value => ({ t: 'String', v });
export const idValue = (v: string): Value => ({ t: 'String', v, id: true });
export const shortIdValue = (v: string): Value => ({ t: 'String', v, id: true, short: true });
export const fullId = (v: Value): Value => (v?.t === 'String' && v.short ? idValue(v.v) : v);
export const asString = (v: Value): Value => (v?.t === 'String' && v.id ? string(v.v) : v);
export const isId = (v: Value): boolean => v?.t === 'String' && v.id === true;
export const asId = (v: Value, read: (text: string) => string = (text) => text): Value => (v?.t === 'String' && !v.id ? idValue(read(v.v)) : v);

export function idsBesideTexts(a: Value, b: Value): 'List' | 'Set' | 'Map' | undefined {
  if (a?.t !== 'Ref' || b?.t !== 'Ref') return undefined;
  const [x, y] = [a.v.type, b.v.type];
  const base = x.name === 'List' || x.name === 'Set' || x.name === 'Map' ? x.name : undefined;
  const at = base === 'Map' ? 1 : 0;
  return base && y.name === base && x.args[at]?.name.toLowerCase() === 'id' && y.args[at]?.name.toLowerCase() === 'string' ? base : undefined;
}

export const stringIn = (v: Value | undefined): string | null => (v?.t === 'String' ? v.v : null);
export const stringOrNull = (v: string | null): Value => (v === null ? null : string(v));
const TRUE: Value = { t: 'Boolean', v: true };
const FALSE: Value = { t: 'Boolean', v: false };
export const boolean = (v: boolean): Value => (v ? TRUE : FALSE);
export const ref = (v: ApexObject): Value => ({ t: 'Ref', v });

export function formatType(t: ApexType): string {
  return t.args.length ? `${t.name}<${t.args.map(formatType).join(', ')}>` : t.name;
}

export function formatRuntimeType(t: ApexType): string {
  if (t.args.length && /^(iterable|iterator|comparator)$/i.test(t.name)) return `System.${t.name}`;
  if (t.args.length && /^(database\.)?batchable$/i.test(t.name)) return 'Database.Batchable';
  const arg = (a: ApexType): string => (a.name === 'Object' && !a.args.length ? 'ANY' : formatRuntimeType(a));
  return t.args.length ? `${t.name}<${t.args.map(arg).join(',')}>` : t.name;
}

export const runtimeTypeName = (v: Exclude<Value, null>): string => (v.t === 'Ref' ? formatRuntimeType(v.v.type) : isId(v) ? 'Id' : v.t);

export function typeNameOf(v: Exclude<Value, null>): string {
  return v.t === 'Ref' ? formatType(v.v.type) : v.t;
}

export function nativeState<T>(self: Value): T {
  return (self as { v: ApexObject }).v.native as T;
}

export function formatDouble(d: number): string {
  if (Number.isNaN(d)) return 'NaN';
  if (!Number.isFinite(d)) return d > 0 ? 'Infinity' : '-Infinity';
  if (d === 0) return Object.is(d, -0) ? '-0.0' : '0.0';
  const abs = Math.abs(d);
  if (abs >= 1e-3 && abs < 1e7) {
    const s = String(d);
    return s.includes('.') ? s : `${s}.0`;
  }
  const shortest = d.toExponential();
  const [mant, exp] = (shortest.includes('.') ? shortest : d.toExponential(1)).split('e') as [string, string];
  return `${mant}E${exp.replace('+', '')}`;
}

export function toApexString(value: Value): string {
  if (value === null) return 'null';
  switch (value.t) {
    case 'Integer':
    case 'Long':
    case 'Boolean':
      return String(value.v);
    case 'String':
      return value.short ? value.v.slice(0, 15) : value.v;
    case 'Decimal':
      return value.v.toString();
    case 'Double':
      return formatDouble(value.v);
    case 'Ref':
      return defaultObjectString(value.v, toApexString);
  }
}

export function defaultObjectString(o: ApexObject, str: (v: Value) => string): string {
  const fields = [...o.fields].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, v]) => `${k}=${str(v)}`);
  const simpleName = o.type.name.slice(o.type.name.lastIndexOf('.') + 1);
  return `${simpleName}:[${fields.join(', ')}]`;
}

export function typeValue(t: ApexType): Value {
  const native: TypeState = { denotes: t };
  return ref({ type: { name: 'Type', args: [] }, fields: new Map(), native });
}

export function denotedType(obj: ApexObject): ApexType | undefined {
  return obj.type.name === 'Type' ? (obj.native as TypeState | undefined)?.denotes : undefined;
}

interface TypeState {
  denotes: ApexType;
}
