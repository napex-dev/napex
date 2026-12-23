// Integer, Long, Decimal, Double, Boolean and Math (cases numbers/*).

import {
  ApexException,
  Decimal,
  NotImplementedError,
  boolean,
  decimal,
  definePlugin,
  double,
  integer,
  long,
  nullArgument,
  string,
  type NativeContext,
  type Value,
} from '@napex/plugin-api';
import { javaText } from './dates.ts';
import { roundQuotient, setScale } from './decimal-rounding.ts';
import { separatorsOf } from './number-locale.ts';


const ROUNDING_MODES = ['UP', 'DOWN', 'CEILING', 'FLOOR', 'HALF_UP', 'HALF_DOWN', 'HALF_EVEN', 'UNNECESSARY'];

/** a / b at the given scale (cases numbers/004-006). */
function divide(a: Decimal, b: Decimal, scale: number, mode: string): Decimal {
  if (b.unscaled === 0n) throw new ApexException('System.MathException', 'Divide by 0');
  const e = scale + b.scale - a.scale;
  let num = a.unscaled * 10n ** BigInt(Math.max(e, 0));
  let den = b.unscaled * 10n ** BigInt(Math.max(-e, 0));
  if (den < 0n) [num, den] = [-num, -den];
  const q = roundQuotient(num, den, mode);
  if (q === undefined) throw new ApexException('System.MathException', 'Scale insufficient to represent division');
  return new Decimal(q, scale);
}

/** Decimal.toPlainString: no exponent, whatever the scale (case numbers/007). */
function plainString(d: Decimal): string {
  if (d.scale > 0) {
    const digits = (d.unscaled < 0n ? -d.unscaled : d.unscaled).toString().padStart(d.scale + 1, '0');
    const cut = digits.length - d.scale;
    return `${d.unscaled < 0n ? '-' : ''}${digits.slice(0, cut)}.${digits.slice(cut)}`;
  }
  return (d.unscaled * 10n ** BigInt(-d.scale)).toString();
}

function toDecimal(v: Value): Decimal {
  if (v === null) throw nullArgument();
  switch (v.t) {
    case 'Decimal':
      return v.v;
    case 'Integer':
    case 'Long':
      return Decimal.fromInt(v.v);
    case 'Double':
      return Decimal.fromDouble(v.v);
  }
  throw new Error(`expected a number, got ${v.t}`);
}

const dec = (v: Value) => toDecimal(v);
const scaleArg = (v: Value | undefined): number => {
  if (v === null || v === undefined) throw nullArgument();
  return (v as { v: number }).v;
};
const modeOf = (v: Value | undefined) => (v?.t === 'Ref' ? String((v.v.native as { name: string }).name) : 'HALF_EVEN');

/** Decimal.equals and Double.equals: equal as numbers across the two types, 1.50 and 1.5 included (case ops/107). */
const DECIMAL_EQUALS = {
  params: ['Object'],
  returns: 'Boolean',
  impl: (_: NativeContext, self: Value, [o]: Value[]) => {
    if (o === null || o === undefined || (o.t !== 'Decimal' && o.t !== 'Double')) return boolean(false);
    // A Double takes what it is compared with as a Double; a Decimal compares the digits (case numbers/154).
    if (self?.t === 'Double') return boolean(self.v === toDecimal(o).toNumber());
    const [a, b] = Decimal.align(toDecimal(self), toDecimal(o));
    return boolean(a === b);
  },
};

const isNumberValue = (v: Exclude<Value, null>) => ['Integer', 'Long', 'Decimal', 'Double'].includes(v.t);

/**
 * The TypeException of a valueOf of an Object that holds no number, naming the value as Java prints it
 * (cases numbers/104, 106, 108). A value without a recorded text is a Gap, never a JS error.
 */
function notANumber(ctx: NativeContext, v: Exclude<Value, null>, kind: 'integer' | 'long' | 'double'): Error {
  const text = v.t === 'Boolean' ? String(v.v) : v.t === 'String' ? v.v : javaText(v);
  if (text !== undefined) return new ApexException('System.TypeException', `Invalid ${kind}: ${text}`);
  return new NotImplementedError(`${kind[0]!.toUpperCase()}${kind.slice(1)}.valueOf of an Object that is a ${v.t}`, ctx.loc);
}

/** Java's Double.parseDouble, which trims white space and takes an exponent (case numbers/108). */
function parseDouble(ctx: NativeContext, v: Value): Value {
  if (v === null) throw nullArgument();
  if (v.t === 'String') {
    if (!/^\s*[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?\s*$/.test(v.v)) throw notANumber(ctx, v, 'double');
    return double(Number(v.v));
  }
  if (!isNumberValue(v)) throw notANumber(ctx, v, 'double');
  return double(toDecimal(v).toNumber());
}

function parseInteger(ctx: NativeContext, v: Value, kind: 'integer' | 'long'): Value {
  if (v === null) throw nullArgument();
  if (v.t === 'String') {
    const t = v.v.trim() === v.v ? v.v : null;
    // A fraction of zeros is allowed: '123.00' and '5.' are 123 and 5 (case numbers/107).
    if (t === null || !/^[+-]?\d+(\.0*)?$/.test(t)) throw new ApexException('System.TypeException', `Invalid ${kind}: ${v.v}`);
    const b = BigInt(t.split('.')[0]!);
    const [lo, hi] = kind === 'integer' ? [-(2n ** 31n), 2n ** 31n - 1n] : [-(2n ** 63n), 2n ** 63n - 1n];
    if (b < lo || b > hi) throw new NotImplementedError(`${kind === 'integer' ? 'Integer' : 'Long'}.valueOf of an out-of-range number`, ctx.loc);
    return kind === 'integer' ? integer(Number(b)) : long(b);
  }
  if (!isNumberValue(v)) throw notANumber(ctx, v, kind);
  // A number truncates toward zero (case numbers/001).
  const d = setScale(toDecimal(v), 0, 'DOWN').unscaled;
  return kind === 'integer' ? integer(Number(d)) : long(d);
}

function parseDecimal(v: Value): Value {
  if (v === null) throw nullArgument();
  if (v.t === 'String') {
    if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(v.v)) throw new ApexException('System.TypeException', `Invalid decimal: ${v.v}`);
    return decimal(Decimal.parse(v.v.replace(/^\+/, '')));
  }
  return decimal(toDecimal(v));
}

/** Integer.format and the like: the user's locale groups thousands and keeps at most three decimals (case tests/Tst_NumberFormatLocale). */
function format(ctx: NativeContext, v: Value): Value {
  const { group, decimal } = separatorsOf(ctx);
  // A Double of 1e15 or more has no fraction, and its exponent form would not group: its whole value is the digits (case tests/Tst_DoubleFormat).
  const d = v?.t === 'Double' && Math.abs(v.v) >= 1e15 && Number.isFinite(v.v) ? Decimal.fromInt(BigInt(v.v)) : toDecimal(v);
  const text = (d.scale > 3 ? setScale(d, 3, 'HALF_EVEN') : d).toString();
  const [whole = '', fraction = ''] = text.replace('-', '').split('.');
  const trimmed = fraction.replace(/0+$/, '');
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, group);
  const negative = text.startsWith('-') && (/[1-9]/.test(whole) || trimmed !== '');
  return string(`${negative ? '-' : ''}${grouped}${trimmed ? decimal + trimmed : ''}`);
}

function numberType(v: Value): 'Integer' | 'Long' | 'Decimal' | 'Double' {
  if (v === null) throw nullArgument();
  if (v.t === 'Integer' || v.t === 'Long' || v.t === 'Decimal' || v.t === 'Double') return v.t;
  throw new Error(`expected a number, got ${v.t}`);
}

/** Math.max/min keep the argument's type (case numbers/001). */
function pick(a: Value, b: Value, max: boolean): Value {
  numberType(a);
  numberType(b);
  const [x, y] = Decimal.align(toDecimal(a), toDecimal(b));
  return (max ? x >= y : x <= y) ? a : b;
}

export const numbersPlugin = definePlugin({
  name: 'stdlib/numbers',
  register(r) {
    r.defineClass('RoundingMode', { namespace: 'System', enumValues: ROUNDING_MODES });

    r.defineClass('Integer', {
      namespace: 'System',
      statics: {
        valueOf: [
          { params: ['String'], returns: 'Integer', impl: (ctx: NativeContext, [v]: Value[]) => parseInteger(ctx, v ?? null, 'integer') },
          // A null that is no String gives null (case numbers/102); a null String throws, in the other overload.
          { params: ['Object'], returns: 'Integer', impl: (ctx: NativeContext, [v]: Value[]) => (v === null || v === undefined ? null : v.t === 'Integer' ? v : parseInteger(ctx, v, 'integer')) },
        ],
      },
      instance: {
        format: { params: [], returns: 'String', impl: (ctx, self) => format(ctx, self) },
        intValue: { params: [], returns: 'Integer', impl: (_, self) => self },
      },
    });

    r.defineClass('Long', {
      namespace: 'System',
      statics: {
        valueOf: [
          { params: ['String'], returns: 'Long', impl: (ctx: NativeContext, [v]: Value[]) => parseInteger(ctx, v ?? null, 'long') },
          { params: ['Object'], returns: 'Long', impl: (ctx: NativeContext, [v]: Value[]) => (v?.t === 'Long' ? v : parseInteger(ctx, v ?? null, 'long')) },
        ],
      },
      instance: {
        format: { params: [], returns: 'String', impl: (ctx, self) => format(ctx, self) },
        intValue: { params: [], returns: 'Integer', impl: (_, self) => integer(Number(BigInt.asIntN(32, (self as { v: bigint }).v))) },
      },
    });

    r.defineClass('Double', {
      namespace: 'System',
      statics: {
        valueOf: [
          { params: ['String'], returns: 'Double', impl: (ctx: NativeContext, [v]: Value[]) => parseDouble(ctx, v ?? null) },
          { params: ['Object'], returns: 'Double', impl: (ctx: NativeContext, [v]: Value[]) => parseDouble(ctx, v ?? null) },
        ],
      },
      instance: {
        equals: DECIMAL_EQUALS,
        // numbers/120: the same grouping and three decimals as the other numbers, with the running user's locale.
        format: { params: [], returns: 'String', impl: (ctx, self) => format(ctx, self) },
        intValue: { params: [], returns: 'Integer', impl: (_, self) => integer(Math.trunc((self as { v: number }).v)) },
        longValue: { params: [], returns: 'Long', impl: (_, self) => long(BigInt(Math.trunc((self as { v: number }).v))) },
      },
    });

    r.defineClass('Decimal', {
      namespace: 'System',
      statics: {
        valueOf: [
          { params: ['String'], returns: 'Decimal', impl: (_: NativeContext, [v]: Value[]) => parseDecimal(v ?? null) },
          // A Double or a Long, an Integer as the Long; no Object and no Decimal (cases numbers/109-111).
          { params: ['Double'], returns: 'Decimal', impl: (_: NativeContext, [v]: Value[]) => parseDecimal(v ?? null) },
          { params: ['Long'], returns: 'Decimal', impl: (_: NativeContext, [v]: Value[]) => parseDecimal(v ?? null) },
        ],
      },
      instance: {
        equals: DECIMAL_EQUALS,
        setScale: [
          { params: ['Integer'], returns: 'Decimal', impl: (_, self, [n]) => decimal(setScale(dec(self), (n as { v: number }).v, 'HALF_EVEN')) },
          { params: ['Integer', 'System.RoundingMode'], returns: 'Decimal', impl: (_, self, [n, m]) => decimal(setScale(dec(self), (n as { v: number }).v, modeOf(m))) },
        ],
        round: [
          { params: [], returns: 'Long', impl: (_, self) => long(setScale(dec(self), 0, 'HALF_EVEN').unscaled) },
          { params: ['System.RoundingMode'], returns: 'Long', impl: (_, self, [m]) => long(setScale(dec(self), 0, modeOf(m)).unscaled) },
        ],
        intValue: { params: [], returns: 'Integer', impl: (_, self) => integer(Number(setScale(dec(self), 0, 'DOWN').unscaled)) },
        longValue: { params: [], returns: 'Long', impl: (_, self) => long(setScale(dec(self), 0, 'DOWN').unscaled) },
        doubleValue: { params: [], returns: 'Double', impl: (_, self) => double(dec(self).toNumber()) },
        scale: { params: [], returns: 'Integer', impl: (_, self) => integer(dec(self).scale) },
        // The digits of the unscaled value, 1 for zero (case numbers/154).
        precision: { params: [], returns: 'Integer', impl: (_, self) => integer(String(dec(self).unscaled).replace('-', '').length) },
        stripTrailingZeros: { params: [], returns: 'Decimal', impl: (_, self) => {
            let d = dec(self);
            while (d.unscaled !== 0n && d.unscaled % 10n === 0n) d = new Decimal(d.unscaled / 10n, d.scale - 1);
            return decimal(d.unscaled === 0n ? new Decimal(0n, 0) : d);
          } },
        format: { params: [], returns: 'String', impl: (ctx, self) => format(ctx, self) },
        divide: [
          { params: ['Decimal', 'Integer'], returns: 'Decimal', impl: (_, self, [b, n]) => decimal(divide(dec(self), dec(b ?? null), scaleArg(n), 'HALF_EVEN')) },
          {
            params: ['Decimal', 'Integer', 'System.RoundingMode'],
            returns: 'Decimal',
            impl: (_, self, [b, n, m]) => {
              if (m === null || m === undefined) throw nullArgument();
              return decimal(divide(dec(self), dec(b ?? null), scaleArg(n), modeOf(m)));
            },
          },
        ],
        toPlainString: { params: [], returns: 'String', impl: (_, self) => string(plainString(dec(self))) },
        // The scale multiplies by the exponent, as in BigDecimal.pow; 0 to 32767 (case numbers/105).
        pow: {
          params: ['Integer'],
          returns: 'Decimal',
          impl: (_, self, [n]) => {
            if (n === null || n === undefined) throw nullArgument();
            const e = (n as { v: number }).v;
            if (e < 0 || e > 32767) throw new ApexException('System.MathException', 'Exponent is out of range');
            return decimal(new Decimal(dec(self).unscaled ** BigInt(e), dec(self).scale * e));
          },
        },
        abs: { params: [], returns: 'Decimal', impl: (_, self) => decimal(new Decimal(dec(self).unscaled < 0n ? -dec(self).unscaled : dec(self).unscaled, dec(self).scale)) },
      },
    });

    r.defineClass('Boolean', {
      namespace: 'System',
      // ops/120: true only for a Boolean of the same value; null and other types are false.
      instance: {
        equals: { params: ['Object'], returns: 'Boolean', impl: (_: NativeContext, self: Value, [o]: Value[]) => boolean(o?.t === 'Boolean' && self?.t === 'Boolean' && o.v === self.v) },
      },
      statics: {
        valueOf: [
          { params: ['String'], returns: 'Boolean', impl: (_: NativeContext, [v]: Value[]) => {
              if (v === null || v === undefined) throw nullArgument();
              return boolean((v as { v: string }).v.toLowerCase() === 'true');
            } },
          // An Object: a Boolean is itself, a String reads as above, any other value is refused with its Java text (case ops/108).
          { params: ['Object'], returns: 'Boolean', impl: (ctx: NativeContext, [v]: Value[]) => {
              if (v === null || v === undefined) throw nullArgument();
              if (v.t === 'Boolean') return v;
              if (v.t === 'String') return boolean(v.v.toLowerCase() === 'true');
              throw new ApexException('System.TypeException', `Invalid boolean or String: ${javaText(v) ?? ctx.toString(v)}`);
            } },
        ],
      },
    });

    const mod = (ctx: NativeContext, a: Value, b: Value): Value => {
      if (a === null || b === null) throw nullArgument();
      if (a.t === 'Integer' && b.t === 'Integer') {
        if (b.v === 0) throw new ApexException('System.MathException', 'Divide by 0');
        return integer(a.v % b.v);
      }
      const [x, y] = [BigInt(a.v as number | bigint), BigInt(b.v as number | bigint)];
      if (y === 0n) throw new ApexException('System.MathException', 'Divide by 0');
      void ctx;
      return long(x % y);
    };
    r.defineClass('Math', {
      namespace: 'System',
      statics: {
        mod: [
          { params: ['Integer', 'Integer'], returns: 'Integer', impl: (ctx, [a, b]) => mod(ctx, a ?? null, b ?? null) },
          { params: ['Long', 'Long'], returns: 'Long', impl: (ctx, [a, b]) => mod(ctx, a ?? null, b ?? null) },
        ],
        abs: [
          { params: ['Integer'], returns: 'Integer', impl: (_, [a]) => integer(Math.abs((a as { v: number }).v)) },
          { params: ['Long'], returns: 'Long', impl: (_, [a]) => long((a as { v: bigint }).v < 0n ? -(a as { v: bigint }).v : (a as { v: bigint }).v) },
          { params: ['Decimal'], returns: 'Decimal', impl: (_, [a]) => decimal(new Decimal(dec(a!).unscaled < 0n ? -dec(a!).unscaled : dec(a!).unscaled, dec(a!).scale)) },
          { params: ['Double'], returns: 'Double', impl: (_, [a]) => double(Math.abs((a as { v: number }).v)) },
        ],
        max: [
          { params: ['Integer', 'Integer'], returns: 'Integer', impl: (_, [a, b]) => pick(a!, b!, true) },
          { params: ['Long', 'Long'], returns: 'Long', impl: (_, [a, b]) => pick(a!, b!, true) },
          { params: ['Decimal', 'Decimal'], returns: 'Decimal', impl: (_, [a, b]) => pick(a!, b!, true) },
          { params: ['Double', 'Double'], returns: 'Double', impl: (_, [a, b]) => pick(a!, b!, true) },
        ],
        min: [
          { params: ['Integer', 'Integer'], returns: 'Integer', impl: (_, [a, b]) => pick(a!, b!, false) },
          { params: ['Long', 'Long'], returns: 'Long', impl: (_, [a, b]) => pick(a!, b!, false) },
          { params: ['Decimal', 'Decimal'], returns: 'Decimal', impl: (_, [a, b]) => pick(a!, b!, false) },
          { params: ['Double', 'Double'], returns: 'Double', impl: (_, [a, b]) => pick(a!, b!, false) },
        ],
        // Decimal rounds half to even and gives an Integer; Double gives a Long (case numbers/001).
        round: [
          { params: ['Decimal'], returns: 'Integer', impl: (_, [a]) => integer(Number(setScale(dec(a!), 0, 'HALF_EVEN').unscaled)) },
          { params: ['Double'], returns: 'Long', impl: (_, [a]) => long(BigInt(Math.round((a as { v: number }).v))) },
        ],
        // Half to even, as a Long (case strings/092).
        roundToLong: {
          params: ['Decimal'],
          returns: 'Long',
          impl: (_, [a]) => {
            if (a === null || a === undefined) throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
            return long(setScale(dec(a), 0, 'HALF_EVEN').unscaled);
          },
        },
        // A Double in [0, 1) (case numbers/102).
        random: [{ params: [], returns: 'Double', impl: () => double(Math.random()) }],
        // The nearest integer, a tie to the even one, as a Double (case numbers/102).
        rint: ['Decimal', 'Double'].map((param) => ({
          params: [param],
          returns: 'Double',
          impl: (_: NativeContext, [a]: Value[]) => {
            const x = dec(a!).toNumber();
            const r = Math.round(x);
            // Math.round takes a tie up; rint takes it to the even integer.
            const rounded = Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r;
            return double(rounded === 0 ? 0 : rounded);
          },
        })),
        // A Decimal gives a Decimal without a scale; a Double, an Integer or a Long gives a Double (case numbers/112).
        // The Double comes first: the first overload that accepts the value wins, and an Integer or Long is the Double's.
        floor: [
          { params: ['Double'], returns: 'Double', impl: (_, [a]) => double(Math.floor(dec(a!).toNumber())) },
          { params: ['Decimal'], returns: 'Decimal', impl: (_, [a]) => decimal(setScale(dec(a!), 0, 'FLOOR')) },
        ],
        ceil: [
          { params: ['Double'], returns: 'Double', impl: (_, [a]) => double(Math.ceil(dec(a!).toNumber())) },
          { params: ['Decimal'], returns: 'Decimal', impl: (_, [a]) => decimal(setScale(dec(a!), 0, 'CEILING')) },
        ],
        pow: { params: ['Double', 'Double'], returns: 'Double', impl: (_, [a, b]) => double(Math.pow(dec(a!).toNumber(), dec(b!).toNumber())) },
        sqrt: { params: ['Double'], returns: 'Double', impl: (_, [a]) => double(Math.sqrt(dec(a!).toNumber())) },
      },
    });
  },
});
