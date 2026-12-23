// The runtime value model. Every Apex value at runtime is one of these.
// Apex `null` is JS `null`.

export class Decimal {
  /** value = unscaled / 10^scale. Scale is kept, as Apex does: 1.50 prints "1.50". */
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

  /** Both values rescaled to the larger scale. */
  static align(a: Decimal, b: Decimal): [bigint, bigint, number] {
    const scale = Math.max(a.scale, b.scale);
    return [a.unscaled * 10n ** BigInt(scale - a.scale), b.unscaled * 10n ** BigInt(scale - b.scale), scale];
  }

  toString(): string {
    if (this.scale === 0) return this.unscaled.toString();
    if (this.scale < 0 || this.adjustedExponent() < -6) return this.scientific();
    const neg = this.unscaled < 0n;
    const digits = (neg ? -this.unscaled : this.unscaled).toString().padStart(this.scale + 1, '0');
    const cut = digits.length - this.scale;
    return `${neg ? '-' : ''}${digits.slice(0, cut)}.${digits.slice(cut)}`;
  }

  /**
   * Java's BigDecimal notation for a negative scale: unscaled 10, scale -6 is
   * "1.0E+7" (case ops/025, a Double cast to Decimal).
   */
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

  /** Java's BigDecimal.valueOf(double): the digits of Double.toString (case ops/025). */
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

/** A runtime type: `List<String>` is { name: 'List', args: [{ name: 'String', args: [] }] }. */
export interface ApexType {
  /** Qualified as Apex prints it, e.g. "Point" or "Outer.Inner". */
  readonly name: string;
  readonly args: readonly ApexType[];
}

/**
 * An object on the Apex heap. One shape for user objects, native objects, and
 * user classes that extend native ones (see docs/explanation/design/language.md).
 */
export interface ApexObject {
  readonly type: ApexType;
  /** User-declared instance fields, by declared name, in declaration order. */
  readonly fields: Map<string, Value>;
  /** State owned by a native class, e.g. a List's items. */
  native?: unknown;
  /** Set on an object made from a source class: what the runtime knows of the class (runtime/src/interpreter/world.ts). */
  user?: unknown;
  /** A list inline SOQL returned and nothing has stored yet: assigned to an SObject variable, it gives its one row (cases soql/004-006). */
  queryResult?: boolean;
}

export type Value =
  | null
  | { t: 'Integer'; v: number }
  | { t: 'Long'; v: bigint }
  | { t: 'Decimal'; v: Decimal }
  | { t: 'Double'; v: number }
  | { t: 'String'; v: string }
  | { t: 'Boolean'; v: boolean }
  | { t: 'Ref'; v: ApexObject };

export type ValueTag = Exclude<Value, null>['t'];

export const integer = (v: number): Value => ({ t: 'Integer', v: v | 0 });
export const long = (v: bigint): Value => ({ t: 'Long', v: BigInt.asIntN(64, v) });
export const decimal = (v: Decimal): Value => ({ t: 'Decimal', v });
export const double = (v: number): Value => ({ t: 'Double', v });
export const string = (v: string): Value => ({ t: 'String', v });

/** A String value, or null for a text that is null. */
export const stringOrNull = (v: string | null): Value => (v === null ? null : string(v));
const TRUE: Value = { t: 'Boolean', v: true };
const FALSE: Value = { t: 'Boolean', v: false };
/** The two Booleans are shared: a Value never changes. */
export const boolean = (v: boolean): Value => (v ? TRUE : FALSE);
export const ref = (v: ApexObject): Value => ({ t: 'Ref', v });

/** `List<String>` for { name: 'List', args: [String] }. */
export function formatType(t: ApexType): string {
  return t.args.length ? `${t.name}<${t.args.map(formatType).join(', ')}>` : t.name;
}

/** The Apex type name of a value: "Integer", "Point", "List<String>". */
export function typeNameOf(v: Exclude<Value, null>): string {
  return v.t === 'Ref' ? formatType(v.v.type) : v.t;
}

/** The native state a native object value carries; the caller names its type. */
export function nativeState<T>(self: Value): T {
  return (self as { v: ApexObject }).v.native as T;
}

/** Formats a Double the way Java's Double.toString does, which Apex follows. */
export function formatDouble(d: number): string {
  if (Number.isNaN(d)) return 'NaN';
  if (!Number.isFinite(d)) return d > 0 ? 'Infinity' : '-Infinity';
  if (d === 0) return Object.is(d, -0) ? '-0.0' : '0.0';
  const abs = Math.abs(d);
  if (abs >= 1e-3 && abs < 1e7) {
    const s = String(d);
    return s.includes('.') ? s : `${s}.0`;
  }
  const [mant, exp] = d.toExponential().split('e') as [string, string];
  return `${mant.includes('.') ? mant : `${mant}.0`}E${exp.replace('+', '')}`;
}

/**
 * String.valueOf(value) for values without a user `toString()` override.
 * Native code should call NativeContext.toString, which honours overrides.
 */
export function toApexString(value: Value): string {
  if (value === null) return 'null';
  switch (value.t) {
    case 'Integer':
    case 'Long':
    case 'Boolean':
    case 'String':
      return String(value.v);
    case 'Decimal':
      return value.v.toString();
    case 'Double':
      return formatDouble(value.v);
    case 'Ref':
      return defaultObjectString(value.v, toApexString);
  }
}

/**
 * Apex's default object format, observed in cases objects/006, 018 and 019:
 * `Pair:[a=1, b=x, child=null]`. Fields and properties (their storage, getters
 * are not called) sorted by ordinal name, so `mProp` comes before `mid`.
 * Inner classes print their simple name (statics/003).
 */
export function defaultObjectString(o: ApexObject, str: (v: Value) => string): string {
  const fields = [...o.fields].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, v]) => `${k}=${str(v)}`);
  const simpleName = o.type.name.slice(o.type.name.lastIndexOf('.') + 1);
  return `${simpleName}:[${fields.join(', ')}]`;
}

/**
 * A System.Type value, as `Foo.class` and Type.forName produce: an object of
 * the native class `Type` whose native slot holds the type it denotes. The
 * runtime creates them for class literals; the stdlib plugin gives them methods.
 */
export function typeValue(t: ApexType): Value {
  const native: TypeState = { denotes: t };
  return ref({ type: { name: 'Type', args: [] }, fields: new Map(), native });
}

/** The type a System.Type value denotes, or undefined if the object is not one. */
export function denotedType(obj: ApexObject): ApexType | undefined {
  return obj.type.name === 'Type' ? (obj.native as TypeState | undefined)?.denotes : undefined;
}

interface TypeState {
  denotes: ApexType;
}
