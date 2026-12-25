import { FunctionRegistry, type FunctionContext } from './registry.ts';
import { FormulaError } from '../evaluator/errors.ts';
import { toNumber, isGeoLocation } from '../evaluator/coercion.ts';
import { decimalRemainder, decimalRound } from '../evaluator/decimal.ts';
import { refuseHalfQuotient } from '../evaluator/quotients.ts';
import type { FormulaValue, GeoLocation } from '../evaluator/context.ts';

function preRoundHalfDown(n: number): number {
  if (n === 0) return 0;
  const precision = 15;
  const digits = Math.floor(Math.log10(Math.abs(n))) + 1;
  const factor = Math.pow(10, precision - digits);
  return Math.round(n * factor) / factor;
}

function truncate(value: number, scale: number): number {
  const factor = Math.pow(10, scale);
  return Math.trunc(value * factor) / factor;
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number, unit: string): number {
  const R = unit.toLowerCase() === 'mi' ? 3958.8 : 6371.0;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function evalNum(ctx: FunctionContext, index: number): number | null {
  const val = ctx.evaluate(ctx.args[index]!);
  if (val === null) return null;
  return toNumber(val);
}

function evalVal(ctx: FunctionContext, index: number): FormulaValue {
  return ctx.evaluate(ctx.args[index]!);
}

export function registerMathFunctions(registry: FunctionRegistry): void {
  registry.register('ABS', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'ABS()'. Expected 1, received " + ctx.args.length);
    const n = evalNum(ctx, 0);
    if (n === null) return null;
    return Math.abs(n);
  });

  registry.register('CEILING', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'CEILING()'. Expected 1, received " + ctx.args.length);
    const n = evalNum(ctx, 0);
    if (n === null) return null;
    const pr = preRoundHalfDown(n);
    if (pr >= 0) return Math.ceil(pr);
    return -Math.ceil(Math.abs(pr));
  });

  registry.register('FLOOR', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'FLOOR()'. Expected 1, received " + ctx.args.length);
    const n = evalNum(ctx, 0);
    if (n === null) return null;
    const pr = preRoundHalfDown(n);
    const result = Math.trunc(pr);
    return result === 0 ? 0 : result;
  });

  registry.register('MCEILING', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'MCEILING()'. Expected 1, received " + ctx.args.length);
    const n = evalNum(ctx, 0);
    if (n === null) return null;
    const result = Math.ceil(n);
    return result === 0 ? 0 : result;
  });

  registry.register('MFLOOR', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'MFLOOR()'. Expected 1, received " + ctx.args.length);
    const n = evalNum(ctx, 0);
    if (n === null) return null;
    return Math.floor(n);
  });

  registry.register('ROUND', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 2)
      throw new FormulaError("Incorrect number of parameters for function 'ROUND()'. Expected 2, received " + ctx.args.length);
    const rounded = ctx.observe(ctx.args[0]!);
    const n = rounded.value === null ? null : toNumber(rounded.value);
    const scale = evalNum(ctx, 1);
    if (n === null || scale === null) return null;
    refuseHalfQuotient(rounded, scale);
    return decimalRound(n, Math.trunc(scale));
  });

  registry.register('TRUNC', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length < 1 || ctx.args.length > 2)
      throw new FormulaError("Incorrect number of parameters for function 'TRUNC()'. Expected 1-2, received " + ctx.args.length);
    const n = evalNum(ctx, 0);
    if (n === null) return null;
    const scale = ctx.args.length > 1 ? evalNum(ctx, 1) : 0;
    if (scale === null) return null;
    return truncate(n, scale);
  });

  registry.register('MOD', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 2)
      throw new FormulaError("Incorrect number of parameters for function 'MOD()'. Expected 2, received " + ctx.args.length);
    const n = evalNum(ctx, 0);
    const d = evalNum(ctx, 1);
    if (n === null || d === null) return null;
    if (d === 0) throw new FormulaError('Division by zero');
    return decimalRemainder(n, d);
  });

  registry.register('MAX', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length < 1)
      throw new FormulaError("Incorrect number of parameters for function 'MAX()'. Expected 1+, received " + ctx.args.length);
    let result: number | null = null;
    for (let i = 0; i < ctx.args.length; i++) {
      const n = evalNum(ctx, i);
      if (n === null) return null;
      if (result === null || n > result) result = n;
    }
    return result;
  });

  registry.register('MIN', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length < 1)
      throw new FormulaError("Incorrect number of parameters for function 'MIN()'. Expected 1+, received " + ctx.args.length);
    let result: number | null = null;
    for (let i = 0; i < ctx.args.length; i++) {
      const n = evalNum(ctx, i);
      if (n === null) return null;
      if (result === null || n < result) result = n;
    }
    return result;
  });

  registry.register('EXP', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'EXP()'. Expected 1, received " + ctx.args.length);
    const n = evalNum(ctx, 0);
    if (n === null) return null;
    return Math.exp(n);
  });

  registry.register('LN', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'LN()'. Expected 1, received " + ctx.args.length);
    const n = evalNum(ctx, 0);
    if (n === null) return null;
    return Math.log(n);
  });

  registry.register('LOG', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'LOG()'. Expected 1, received " + ctx.args.length);
    const n = evalNum(ctx, 0);
    if (n === null) return null;
    return Math.log10(n);
  });

  registry.register('SQRT', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'SQRT()'. Expected 1, received " + ctx.args.length);
    const n = evalNum(ctx, 0);
    if (n === null) return null;
    return Math.sqrt(n);
  });

  registry.register('PI', (_ctx: FunctionContext): FormulaValue => {
    if (_ctx.args.length !== 0)
      throw new FormulaError("Incorrect number of parameters for function 'PI()'. Expected 0, received " + _ctx.args.length);
    return Math.PI;
  });

  registry.register('POWER', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 2)
      throw new FormulaError("Incorrect number of parameters for function 'POWER()'. Expected 2, received " + ctx.args.length);
    const base = evalNum(ctx, 0);
    const exp = evalNum(ctx, 1);
    if (base === null || exp === null) return null;
    if (base !== 0 && Math.log10(Math.abs(base)) * exp > 64) {
      throw new FormulaError('Exponent overflow');
    }
    let result = Math.pow(base, exp);
    if (Math.abs(result) < 1e-39 && result !== 0) {
      result = 0;
    }
    return result;
  });

  registry.register('RAND', (_ctx: FunctionContext): FormulaValue => {
    if (_ctx.args.length !== 0)
      throw new FormulaError("Incorrect number of parameters for function 'RAND()'. Expected 0, received " + _ctx.args.length);
    return Math.random();
  });

  registry.register('DISTANCE', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 3)
      throw new FormulaError("Incorrect number of parameters for function 'DISTANCE()'. Expected 3, received " + ctx.args.length);
    const loc1 = evalVal(ctx, 0);
    const loc2 = evalVal(ctx, 1);
    const unitVal = evalVal(ctx, 2);

    if (loc1 === null || loc2 === null || unitVal === null) return null;

    if (!isGeoLocation(loc1)) {
      throw new FormulaError('DISTANCE: first argument must be a GeoLocation');
    }
    if (!isGeoLocation(loc2)) {
      throw new FormulaError('DISTANCE: second argument must be a GeoLocation');
    }
    if (typeof unitVal !== 'string') {
      throw new FormulaError('DISTANCE: third argument must be a string ("mi" or "km")');
    }

    const unit = unitVal.toLowerCase();
    if (unit !== 'mi' && unit !== 'km') {
      throw new FormulaError('DISTANCE: unit must be "mi" or "km"');
    }

    if (loc1.latitude === null || loc2.latitude === null) return null;
    return haversineDistance(loc1.latitude, loc1.longitude, loc2.latitude, loc2.longitude, unit);
  });

  registry.register('GEOLOCATION', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 2)
      throw new FormulaError("Incorrect number of parameters for function 'GEOLOCATION()'. Expected 2, received " + ctx.args.length);
    const lat = evalNum(ctx, 0);
    const lng = evalNum(ctx, 1);
    if (lat === null || lng === null) return null;
    if (lat < -90 || lat > 90) {
      throw new FormulaError('GEOLOCATION: latitude must be between -90 and 90');
    }
    if (lng < -180 || lng > 180) {
      throw new FormulaError('GEOLOCATION: longitude must be between -180 and 180');
    }
    return { latitude: lat, longitude: lng } as GeoLocation;
  });
}
