// Integer, Long, Decimal, Double, Boolean and Math (cases numbers/*).

import {
  ApexException,
  Decimal,
  NotImplementedError,
  boolean,
  decimal,
  defineNativeClasses,
  double,
  integer,
  long,
  nullArgument,
  required,
  string,
  type NativeContext,
  type SourceLoc,
  type Value,
} from '@napex/apex-model';
import { javaText } from '../dates/dates.ts';
import { roundQuotient, setScale } from './decimal-rounding.ts';
import { separatorsOf } from './number-locale.ts';


const ROUNDING_MODES = ['UP', 'DOWN', 'CEILING', 'FLOOR', 'HALF_UP', 'HALF_DOWN', 'HALF_EVEN', 'UNNECESSARY'];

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

const DECIMAL_EQUALS = {
  params: ['Object'],
  returns: 'Boolean',
  impl: (_: NativeContext, self: Value, [o]: Value[]) => {
    if (o === null || o === undefined || (o.t !== 'Decimal' && o.t !== 'Double')) return boolean(false);
    if (self?.t === 'Double') return boolean(self.v === toDecimal(o).toNumber());
    const [a, b] = Decimal.align(toDecimal(self), toDecimal(o));
    return boolean(a === b);
  },
};

const isNumberValue = (v: Exclude<Value, null>) => ['Integer', 'Long', 'Decimal', 'Double'].includes(v.t);

function notANumber(ctx: NativeContext, v: Exclude<Value, null>, kind: 'integer' | 'long' | 'double'): Error {
  const text = v.t === 'Boolean' ? String(v.v) : v.t === 'String' ? v.v : javaText(v);
  if (text !== undefined) return new ApexException('System.TypeException', `Invalid ${kind}: ${text}`);
  return new NotImplementedError(`${kind[0]!.toUpperCase()}${kind.slice(1)}.valueOf of an Object that is a ${v.t}`, ctx.loc);
}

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
    if (t === null || !/^[+-]?\d+(\.0*)?$/.test(t)) throw new ApexException('System.TypeException', `Invalid ${kind}: ${v.v}`);
    const b = BigInt(t.split('.')[0]!);
    const [lo, hi] = kind === 'integer' ? [-(2n ** 31n), 2n ** 31n - 1n] : [-(2n ** 63n), 2n ** 63n - 1n];
    if (b < lo || b > hi) throw new NotImplementedError(`${kind === 'integer' ? 'Integer' : 'Long'}.valueOf of an out-of-range number`, ctx.loc);
    return kind === 'integer' ? integer(Number(b)) : long(b);
  }
  if (!isNumberValue(v)) throw notANumber(ctx, v, kind);
  const d = setScale(toDecimal(v), 0, 'DOWN').unscaled;
  return kind === 'integer' ? integer(Number(d)) : long(d);
}

function parseDecimal(v: Value): Value {
  if (v === null) throw nullArgument();
  if (v.t === 'String') {
    if (/^[+-]?(\d+\.?\d*|\.\d+)[eE][+-]?\d+$/.test(v.v)) throw new NotImplementedError('Decimal.valueOf of a text with an exponent');
    if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(v.v)) throw new ApexException('System.TypeException', `Invalid decimal: ${v.v}`);
    return decimal(Decimal.parse(v.v.replace(/^\+/, '')));
  }
  return decimal(toDecimal(v));
}

export function formatNumber(v: Value, locale: string, loc?: SourceLoc): Value {
  const { group, decimal } = separatorsOf(locale, loc);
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

function pick(a: Value, b: Value, max: boolean): Value {
  numberType(a);
  numberType(b);
  const [x, y] = Decimal.align(toDecimal(a), toDecimal(b));
  return (max ? x >= y : x <= y) ? a : b;
}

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
        equals: DECIMAL_EQUALS,
        intValue: { params: [], returns: 'Integer', impl: (_, self) => integer(Math.trunc((self as { v: number }).v)) },
        longValue: { params: [], returns: 'Long', impl: (_, self) => long(BigInt(Math.trunc((self as { v: number }).v))) },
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
        equals: DECIMAL_EQUALS,
        setScale: [
          { params: ['Integer'], returns: 'Decimal', impl: (_, self, [n]) => decimal(setScale(dec(self), (required(n) as { v: number }).v, 'HALF_EVEN')) },
          { params: ['Integer', 'System.RoundingMode'], returns: 'Decimal', impl: (_, self, [n, m]) => decimal(setScale(dec(self), (required(n) as { v: number }).v, modeOf(m))) },
        ],
        round: [
          { params: [], returns: 'Long', impl: (_, self) => long(setScale(dec(self), 0, 'HALF_EVEN').unscaled) },
          { params: ['System.RoundingMode'], returns: 'Long', impl: (_, self, [m]) => long(setScale(dec(self), 0, modeOf(m)).unscaled) },
        ],
        intValue: { params: [], returns: 'Integer', impl: (_, self) => integer(Number(setScale(dec(self), 0, 'DOWN').unscaled)) },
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
        equals: { params: ['Object'], returns: 'Boolean', impl: (_: NativeContext, self: Value, [o]: Value[]) => boolean(o?.t === 'Boolean' && self?.t === 'Boolean' && o.v === self.v) },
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
      statics: {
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
          { params: ['Decimal'], returns: 'Integer', impl: (_, [a]) => integer(Number(setScale(dec(a!), 0, 'HALF_EVEN').unscaled)) },
          { params: ['Double'], returns: 'Long', impl: (_, [a]) => long(BigInt(Math.round((a as { v: number }).v))) },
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
            const x = dec(a!).toNumber();
            const r = Math.round(x);
            const rounded = Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r;
            return double(rounded === 0 ? 0 : rounded);
          },
        })),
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
