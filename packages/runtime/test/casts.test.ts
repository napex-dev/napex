import { describe, expect, it } from 'vitest';
import { Decimal, decimal, double, long, toApexString, type Value } from '@napex/plugin-api';
import { narrowCast, widenCast } from '../src/ops.ts';

type Num = Extract<Value, { t: 'Integer' | 'Long' | 'Decimal' | 'Double' }>;
const num = (v: Value) => v as Num;

describe('numeric casts', () => {
  it('turns a Double into the Decimal of its printed digits', () => {
    expect(Decimal.fromDouble(0.1).toString()).toBe('0.1');
    expect(Decimal.fromDouble(1e7).toString()).toBe('1.0E+7');
    expect(Decimal.fromDouble(-2.5).toString()).toBe('-2.5');
    expect(Decimal.fromDouble(1e-5).toString()).toBe('0.000010');
  });

  it('widens Decimal and Double both ways', () => {
    expect(toApexString(widenCast(num(decimal(Decimal.parse('10000000.0'))), 'Double'))).toBe('1.0E7');
    expect(toApexString(widenCast(num(double(2.5)), 'Decimal'))).toBe('2.5');
  });

  it('narrows like Java: truncates, wraps integers, saturates doubles', () => {
    expect(narrowCast(num(long(3000000000n)), 'Integer')).toEqual({ t: 'Integer', v: -1294967296 });
    expect(narrowCast(num(decimal(Decimal.parse('-2.7'))), 'Integer')).toEqual({ t: 'Integer', v: -2 });
    expect(narrowCast(num(decimal(Decimal.fromDouble(1e7))), 'Long')).toEqual({ t: 'Long', v: 10000000n });
    expect(narrowCast(num(double(1e20)), 'Integer')).toEqual({ t: 'Integer', v: 2147483647 });
  });
});
