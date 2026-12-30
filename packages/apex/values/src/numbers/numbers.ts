// Integer, Long, Decimal, Double, Boolean and Math (cases numbers/*).

import {
  ApexException,
  Decimal,
  decimalOfDouble,
  formatDouble,
  holdsNaN,
  notADecimal,
  NotImplementedError,
  boolean,
  decimal,
  defineNativeClasses,
  double,
  expandable,
  integer,
  long,
  nullArgument,
  pow10,
  required,
  string,
  wholeOfDouble,
  type NativeContext,
  type NativeMethod,
  type SourceLoc,
  type Value,
} from '@napex/apex-model';
import { javaText } from '../dates/dates.ts';
import { roundQuotient, setScale } from './decimal-rounding.ts';
import { acos, asin, atan, atan2, cbrt, cosh, sinh, tanh } from './java-math/fdlibm.ts';
import { cos, exp, log, log10, sin, tan } from './java-math/intel-libm.ts';
import { numberSymbolsOf, type NumberSymbols } from './number-locale.ts';


const ROUNDING_MODES = ['UP', 'DOWN', 'CEILING', 'FLOOR', 'HALF_UP', 'HALF_DOWN', 'HALF_EVEN', 'UNNECESSARY'];

function divide(a: Decimal, b: Decimal, scale: number, mode: string): Decimal {
  if (b.unscaled === 0n) throw new ApexException('System.MathException', 'Divide by 0');
  const e = scale + b.scale - a.scale;
  let num = a.unscaled * pow10(Math.max(e, 0));
  let den = b.unscaled * pow10(Math.max(-e, 0));
  if (den < 0n) [num, den] = [-num, -den];
  const q = roundQuotient(num, den, mode);
  if (q === undefined) throw new ApexException('System.MathException', 'Scale insufficient to represent division');
  return new Decimal(q, scale);
}

function plainString(d: Decimal): string {
  if (d.scale > 0) {
    const digits = (d.unscaled < 0n ? -d.unscaled : d.unscaled).toString().padStart(expandable(d.scale) + 1, '0');
    const cut = digits.length - d.scale;
    return `${d.unscaled < 0n ? '-' : ''}${digits.slice(0, cut)}.${digits.slice(cut)}`;
  }
  return (d.unscaled * pow10(-d.scale)).toString();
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
      return decimalOfDouble(v.v);
  }
  throw new Error(`expected a number, got ${v.t}`);
}

const dec = (v: Value) => toDecimal(v);
const asDouble = (v: Value): number => {
  if (holdsNaN(v)) throw notADecimal('NaN', true);
  return v?.t === 'Double' ? v.v : dec(v).toNumber();
};

function integerInRange(whole: bigint): Value {
  if (BigInt.asIntN(32, whole) !== whole) throw new ApexException('System.MathException', `Integer overflow: ${whole}`);
  return integer(Number(whole));
}

const scaleArg = (v: Value | undefined): number => {
  if (v === null || v === undefined) throw nullArgument();
  return (v as { v: number }).v;
};
const modeOf = (v: Value | undefined) => (v?.t === 'Ref' ? String((v.v.native as { name: string }).name) : 'HALF_EVEN');

const SYSTEM_COMPARED = {
  equals: { params: ['Object'], returns: 'Boolean', impl: (ctx: NativeContext, self: Value, [o]: Value[]) => boolean(ctx.systemEquals(self, o ?? null)) },
  hashCode: { params: [], returns: 'Integer', impl: (ctx: NativeContext, self: Value) => integer(ctx.systemHashCode(self)) },
};

const isNumberValue = (v: Exclude<Value, null>) => ['Integer', 'Long', 'Decimal', 'Double'].includes(v.t);

function notANumber(ctx: NativeContext, v: Exclude<Value, null>, kind: 'integer' | 'long' | 'double'): Error {
  const text = v.t === 'Boolean' ? String(v.v) : v.t === 'String' ? v.v : javaText(v);
  if (text !== undefined) return new ApexException('System.TypeException', `Invalid ${kind}: ${text}`);
  return new NotImplementedError(`${kind[0]!.toUpperCase()}${kind.slice(1)}.valueOf of an Object that is a ${v.t}`, ctx.loc);
}

const AROUND_A_DOUBLE = /^[\x00- ]+|[\x00- ]+$/g;
const DECIMAL_DOUBLE = /^([+-]?(?:NaN|Infinity|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?[dDfF]?))$/;
const HEX_DOUBLE = /^([+-]?)0[xX](?=\.?[\da-fA-F])([\da-fA-F]*)\.?([\da-fA-F]*)[pP]([+-]?\d+)[dDfF]?$/;
const SMALLEST_BINARY_EXPONENT = -1074;

function hexDouble(ctx: NativeContext, [, sign, whole, fraction, power]: RegExpExecArray): number {
  const mantissa = Number(`0x0${whole}${fraction}`);
  const exponent = Number(power) - 4 * fraction!.length;
  if (!Number.isSafeInteger(mantissa) || exponent < SMALLEST_BINARY_EXPONENT) {
    throw new NotImplementedError('Double.valueOf of a hexadecimal text past the precision of a Double', ctx.loc);
  }
  const magnitude = mantissa === 0 ? 0 : mantissa * 2 ** exponent;
  return sign === '-' ? -magnitude : magnitude;
}

function parseDouble(ctx: NativeContext, v: Value): Value {
  if (v === null) throw nullArgument();
  if (v.t === 'String') {
    const text = v.v.replace(AROUND_A_DOUBLE, '');
    const decimalMatch = DECIMAL_DOUBLE.exec(text);
    if (decimalMatch) return double(Number(decimalMatch[1]!.replace(/[dDfF]$/, '')));
    const hexMatch = HEX_DOUBLE.exec(text);
    if (hexMatch) return double(hexDouble(ctx, hexMatch));
    throw notANumber(ctx, v, 'double');
  }
  if (!isNumberValue(v)) throw notANumber(ctx, v, 'double');
  return double(toDecimal(v).toNumber());
}

function parseInteger(ctx: NativeContext, v: Value, kind: 'integer' | 'long'): Value {
  if (v === null) throw nullArgument();
  if (v.t === 'String') {
    const t = v.v.trim() === v.v ? v.v : null;
    if (t === null || !/^[+-]?\d+(\.0*)?$/.test(t)) throw new ApexException('System.TypeException', `Invalid ${kind}: ${v.v}`);
    const b = BigInt(t.split('.')[0]!);
    const [lo, hi] = kind === 'integer' ? [-(2n ** 31n), 2n ** 31n - 1n] : [-(2n ** 63n), 2n ** 63n - 1n];
    if (b < lo || b > hi) throw new NotImplementedError(`${kind === 'integer' ? 'Integer' : 'Long'}.valueOf of an out-of-range number`, ctx.loc);
    return kind === 'integer' ? integer(Number(b)) : long(b);
  }
  if (!isNumberValue(v)) throw notANumber(ctx, v, kind);
  const d = v.t === 'Double' && !Number.isFinite(v.v) ? wholeOfDouble(v.v, kind === 'integer' ? 32 : 64) : setScale(toDecimal(v), 0, 'DOWN').unscaled;
  return kind === 'integer' ? integer(Number(d)) : long(d);
}

const KEPT_DIGITS = 33;
const MIN_SCALE = -(2 ** 31);
const MAX_SCALE = 2 ** 31 - 1;

const digitCount = (unscaled: bigint): number => (unscaled < 0n ? -unscaled : unscaled).toString().length;

function asciiDigit(digit: string): string {
  if (digit.length > 1) return digit;
  let zeroes = digit.charCodeAt(0);
  while (/\p{Nd}/u.test(String.fromCharCode(zeroes - 1))) zeroes--;
  return String((digit.charCodeAt(0) - zeroes) % 10);
}

function keptDigits(d: Decimal): Decimal {
  const excess = digitCount(d.unscaled) - KEPT_DIGITS;
  if (excess <= 0) return d;
  let kept = setScale(d, d.scale - excess, 'HALF_EVEN');
  if (digitCount(kept.unscaled) > KEPT_DIGITS) kept = new Decimal(kept.unscaled / 10n, kept.scale - 1);
  if (kept.scale < MIN_SCALE) throw new NotImplementedError('Decimal.valueOf that rounds past the largest exponent');
  return kept;
}

function decimalOfText(text: string): Decimal {
  const invalid = () => new ApexException('System.TypeException', `Invalid decimal: ${text}`);
  const match = /^([+-]?(?:\d+\.?\d*|\.\d+))(?:[eE]([+-]?\d+))?$/.exec(text.replace(/\p{Nd}/gu, asciiDigit));
  if (!match) throw invalid();
  const mantissa = Decimal.parse(match[1]!.replace(/^\+/, ''));
  const scale = mantissa.scale - Number(match[2] ?? 0);
  if (scale < MIN_SCALE || scale > MAX_SCALE) throw invalid();
  return keptDigits(new Decimal(mantissa.unscaled, scale));
}

function parseDecimal(v: Value): Value {
  if (v === null) throw nullArgument();
  return decimal(v.t === 'String' ? decimalOfText(v.v) : toDecimal(v));
}

export function formatNumber(v: Value, locale: string, loc?: SourceLoc): Value {
  const symbols = numberSymbolsOf(locale, loc);
  if (v?.t === 'Double' && !Number.isFinite(v.v)) return string(Number.isNaN(v.v) ? symbols.nan : (v.v < 0 ? symbols.minus : '') + symbols.infinity);
  const d = v?.t === 'Double' && Math.abs(v.v) >= 1e15 ? Decimal.fromInt(BigInt(v.v)) : toDecimal(v);
  const negative = v?.t === 'Double' ? v.v < 0 || Object.is(v.v, -0) : d.unscaled < 0n;
  const text = plainString(d.scale > 3 ? setScale(d, 3, 'HALF_EVEN') : d);
  const [whole = '', fraction = ''] = text.replace('-', '').split('.');
  return string(localized(negative, whole, fraction.replace(/0+$/, ''), symbols));
}

export function formatScaled(d: Decimal, scale: number, locale: string, loc?: SourceLoc): string {
  const [whole = '', fraction = ''] = plainString(setScale(d, scale, 'HALF_UP')).replace('-', '').split('.');
  return localized(d.unscaled < 0n, whole, fraction, numberSymbolsOf(locale, loc));
}

function localized(negative: boolean, whole: string, fraction: string, symbols: NumberSymbols): string {
  const grouped = whole.replace(symbols.lakh ? /\B(?=(\d\d)*\d{3}$)/g : /\B(?=(\d{3})+$)/g, symbols.group);
  const written = `${grouped}${fraction ? symbols.decimal + fraction : ''}`;
  const digits = written.replace(/[0-9]/g, (digit) => String.fromCharCode(symbols.zero.charCodeAt(0) + Number(digit)));
  return `${negative ? symbols.minus : ''}${digits}`;
}

function numberType(v: Value): 'Integer' | 'Long' | 'Decimal' | 'Double' {
  if (v === null) throw nullArgument();
  if (v.t === 'Integer' || v.t === 'Long' || v.t === 'Decimal' || v.t === 'Double') return v.t;
  throw new Error(`expected a number, got ${v.t}`);
}

function pick(a: Value, b: Value, max: boolean): Value {
  numberType(a);
  numberType(b);
  if (a?.t === 'Double' && b?.t === 'Double' && !(Number.isFinite(a.v) && Number.isFinite(b.v))) return double(max ? Math.max(a.v, b.v) : Math.min(a.v, b.v));
  const [x, y] = Decimal.align(toDecimal(a), toDecimal(b));
  return (max ? x >= y : x <= y) ? a : b;
}

const decimalResult = (x: number): Value => decimal(decimalOfDouble(x));

const mathFunction = (parameters: number, compute: (...args: number[]) => number): NativeMethod[] =>
  ([['Double', double], ['Decimal', decimalResult]] as const).map(([type, result]) => ({
    params: Array<string>(parameters).fill(type),
    returns: type,
    impl: (_, args) => result(compute(...args.map(asDouble))),
  }));

const squareRoot = (x: number): number => {
  if (x < 0) throw new ApexException('System.MathException', `Negative argument: ${formatDouble(x)}`);
  return Math.sqrt(x);
};

const withinOne = (compute: (x: number) => number) => (x: number): number => {
  if (Math.abs(x) > 1) throw new ApexException('System.MathException', 'Invalid argument');
  return compute(x);
};

export const numbersClasses = defineNativeClasses({
  name: 'apex-values/numbers',
  register(r) {
    r.defineClass('RoundingMode', { namespace: 'System', enumValues: ROUNDING_MODES });

    r.defineClass('Integer', {
      namespace: 'System',
      statics: {
        valueOf: [
          { params: ['String'], returns: 'Integer', impl: (ctx: NativeContext, [v]: Value[]) => parseInteger(ctx, v ?? null, 'integer') },
          { params: ['Object'], returns: 'Integer', impl: (ctx: NativeContext, [v]: Value[]) => (v === null || v === undefined ? null : v.t === 'Integer' ? v : parseInteger(ctx, v, 'integer')) },
        ],
      },
      instance: {
        ...SYSTEM_COMPARED,
        intValue: { params: [], returns: 'Integer', impl: (_, self) => self },
      },
    });

    r.defineClass('Long', {
      namespace: 'System',
      statics: {
        valueOf: [
          { params: ['String'], returns: 'Long', impl: (ctx: NativeContext, [v]: Value[]) => parseInteger(ctx, v ?? null, 'long') },
        ],
      },
      instance: {
        ...SYSTEM_COMPARED,
        intValue: { params: [], returns: 'Integer', impl: (_, self) => integer(Number(BigInt.asIntN(32, (self as { v: bigint }).v))) },
      },
    });

    r.defineClass('Double', {
      namespace: 'System',
      statics: {
        valueOf: [
          { params: ['String'], returns: 'Double', impl: (ctx: NativeContext, [v]: Value[]) => parseDouble(ctx, v ?? null) },
          { params: ['Object'], returns: 'Double', impl: (ctx: NativeContext, [v]: Value[]) => (v === null || v === undefined ? null : parseDouble(ctx, v)) },
        ],
      },
      instance: {
        ...SYSTEM_COMPARED,
        intValue: { params: [], returns: 'Integer', impl: (_, self) => integer(Number(wholeOfDouble((self as { v: number }).v, 32))) },
        longValue: { params: [], returns: 'Long', impl: (_, self) => long(wholeOfDouble((self as { v: number }).v, 64)) },
      },
    });

    r.defineClass('Decimal', {
      namespace: 'System',
      statics: {
        valueOf: [
          { params: ['String'], returns: 'Decimal', impl: (_: NativeContext, [v]: Value[]) => parseDecimal(v ?? null) },
          { params: ['Double'], returns: 'Decimal', impl: (_: NativeContext, [v]: Value[]) => parseDecimal(v ?? null) },
          { params: ['Long'], returns: 'Decimal', impl: (_: NativeContext, [v]: Value[]) => parseDecimal(v ?? null) },
        ],
      },
      instance: {
        ...SYSTEM_COMPARED,
        setScale: [
          { params: ['Integer'], returns: 'Decimal', impl: (_, self, [n]) => decimal(setScale(dec(self), (required(n) as { v: number }).v, 'HALF_EVEN')) },
          { params: ['Integer', 'System.RoundingMode'], returns: 'Decimal', impl: (_, self, [n, m]) => decimal(setScale(dec(self), (required(n) as { v: number }).v, modeOf(m))) },
        ],
        round: [
          { params: [], returns: 'Long', impl: (_, self) => long(setScale(dec(self), 0, 'HALF_EVEN').unscaled) },
          { params: ['System.RoundingMode'], returns: 'Long', impl: (_, self, [m]) => long(setScale(dec(self), 0, modeOf(m)).unscaled) },
        ],
        intValue: { params: [], returns: 'Integer', impl: (_, self) => integer(Number(BigInt.asIntN(32, setScale(dec(self), 0, 'DOWN').unscaled))) },
        longValue: { params: [], returns: 'Long', impl: (_, self) => long(setScale(dec(self), 0, 'DOWN').unscaled) },
        doubleValue: { params: [], returns: 'Double', impl: (_, self) => double(dec(self).toNumber()) },
        scale: { params: [], returns: 'Integer', impl: (_, self) => integer(dec(self).scale) },
        precision: { params: [], returns: 'Integer', impl: (_, self) => integer(String(dec(self).unscaled).replace('-', '').length) },
        stripTrailingZeros: { params: [], returns: 'Decimal', impl: (_, self) => {
            let d = dec(self);
            while (d.unscaled !== 0n && d.unscaled % 10n === 0n) d = new Decimal(d.unscaled / 10n, d.scale - 1);
            return decimal(d.unscaled === 0n ? new Decimal(0n, 0) : d);
          } },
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
      instance: {
        ...SYSTEM_COMPARED,
      },
      statics: {
        valueOf: [
          { params: ['String'], returns: 'Boolean', impl: (_: NativeContext, [v]: Value[]) => {
              if (v === null || v === undefined) throw nullArgument();
              return boolean((v as { v: string }).v.toLowerCase() === 'true');
            } },
          { params: ['Object'], returns: 'Boolean', impl: (ctx: NativeContext, [v]: Value[]) => {
              if (v === null || v === undefined) throw nullArgument();
              if (v.t === 'Boolean') return v;
              if (v.t === 'String') return boolean(v.v.toLowerCase() === 'true');
              throw new ApexException('System.TypeException', `Invalid boolean or String: ${javaText(v) ?? ctx.toString(v)}`);
            } },
        ],
      },
    });

    const mod = (a: Value, b: Value): Value => {
      if (a === null || b === null) throw nullArgument();
      if (a.t === 'Integer' && b.t === 'Integer') {
        if (b.v === 0) throw new ApexException('System.MathException', 'Divide by 0');
        return integer(a.v % b.v);
      }
      const [x, y] = [BigInt(a.v as number | bigint), BigInt(b.v as number | bigint)];
      if (y === 0n) throw new ApexException('System.MathException', 'Divide by 0');
      return long(x % y);
    };
    r.defineClass('Math', {
      namespace: 'System',
      documentedMethods: [],
      properties: {
        E: { type: 'Double', final: true, get: () => double(Math.E) },
        PI: { type: 'Double', final: true, get: () => double(Math.PI) },
      },
      statics: {
        acos: mathFunction(1, withinOne(acos)),
        asin: mathFunction(1, withinOne(asin)),
        atan: mathFunction(1, atan),
        atan2: mathFunction(2, atan2),
        cbrt: mathFunction(1, cbrt),
        cos: mathFunction(1, cos),
        cosh: mathFunction(1, cosh),
        exp: mathFunction(1, exp),
        log: mathFunction(1, log),
        log10: mathFunction(1, log10),
        signum: mathFunction(1, Math.sign),
        sin: mathFunction(1, sin),
        sinh: mathFunction(1, sinh),
        tan: mathFunction(1, tan),
        tanh: mathFunction(1, tanh),
        mod: [
          { params: ['Integer', 'Integer'], returns: 'Integer', impl: (_, [a, b]) => mod(a ?? null, b ?? null) },
          { params: ['Long', 'Long'], returns: 'Long', impl: (_, [a, b]) => mod(a ?? null, b ?? null) },
        ],
        abs: [
          { params: ['Integer'], returns: 'Integer', impl: (_, [a]) => integer(Math.abs((required(a) as { v: number }).v)) },
          { params: ['Long'], returns: 'Long', impl: (_, [a]) => long((required(a) as { v: bigint }).v < 0n ? -(a as { v: bigint }).v : (a as { v: bigint }).v) },
          { params: ['Decimal'], returns: 'Decimal', impl: (_, [a]) => decimal(new Decimal(dec(required(a)).unscaled < 0n ? -dec(a!).unscaled : dec(a!).unscaled, dec(a!).scale)) },
          { params: ['Double'], returns: 'Double', impl: (_, [a]) => double(Math.abs((required(a) as { v: number }).v)) },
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
        round: [
          { params: ['Double'], returns: 'Integer', impl: (_, [a]) => integerInRange(wholeOfDouble(Math.round(asDouble(a!)), 64)) },
          { params: ['Decimal'], returns: 'Integer', impl: (_, [a]) => integer(Number(BigInt.asIntN(32, setScale(dec(a!), 0, 'HALF_EVEN').unscaled))) },
        ],
        roundToLong: {
          params: ['Decimal'],
          returns: 'Long',
          impl: (_, [a]) => {
            if (a === null || a === undefined) throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
            return long(setScale(dec(a), 0, 'HALF_EVEN').unscaled);
          },
        },
        random: [{ params: [], returns: 'Double', impl: () => double(Math.random()) }],
        rint: ['Decimal', 'Double'].map((param) => ({
          params: [param],
          returns: 'Double',
          impl: (_: NativeContext, [a]: Value[]) => {
            const x = asDouble(a!);
            const r = Math.round(x);
            const rounded = Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r;
            return double(rounded === 0 ? 0 : rounded);
          },
        })),
        floor: [
          { params: ['Double'], returns: 'Double', impl: (_, [a]) => double(Math.floor(asDouble(a!))) },
          { params: ['Decimal'], returns: 'Decimal', impl: (_, [a]) => decimal(setScale(dec(a!), 0, 'FLOOR')) },
        ],
        ceil: [
          { params: ['Double'], returns: 'Double', impl: (_, [a]) => double(Math.ceil(asDouble(a!))) },
          { params: ['Decimal'], returns: 'Decimal', impl: (_, [a]) => decimal(setScale(dec(a!), 0, 'CEILING')) },
        ],
        pow: { params: ['Double', 'Double'], returns: 'Double', impl: (_, [a, b]) => double(Math.pow(asDouble(a!), asDouble(b!))) },
        sqrt: mathFunction(1, squareRoot),
      },
    });
  },
});
