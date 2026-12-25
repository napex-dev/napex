import { FunctionRegistry, type FunctionContext } from './registry.ts';
import { FormulaError } from '../evaluator/errors.ts';
import { isBlank, isDate, isGeoLocation, isSfTime, toBoolean } from '../evaluator/coercion.ts';
import { isAnyPicklistValue } from '../evaluator/schema.ts';
import { operandType } from '../evaluator/operators.ts';
import type { FormulaValue } from '../evaluator/context.ts';

function sameValue(a: FormulaValue, b: FormulaValue): boolean {
  if (isAnyPicklistValue(a)) a = String(a);
  if (isAnyPicklistValue(b)) b = String(b);
  if (a === null || b === null) return a === b;
  if (isDate(a) && isDate(b)) return a.getTime() === b.getTime();
  if (isSfTime(a) && isSfTime(b)) return a.timeInMillis === b.timeInMillis;
  if (isGeoLocation(a) && isGeoLocation(b)) return a.latitude === b.latitude && a.longitude === b.longitude;
  return a === b;
}

function ifFn(ctx: FunctionContext): FormulaValue {
  const { args } = ctx;
  if (args.length < 2 || args.length > 3)
    throw new FormulaError("Incorrect number of parameters for function 'IF()'. Expected 2-3, received " + args.length);
  const cond = ctx.evaluate(args[0]!);
  const b = toBoolean(cond);
  if (b === true) return ctx.evaluate(args[1]!);
  return args[2] ? ctx.evaluate(args[2]) : null;
}

function ifsFn(ctx: FunctionContext): FormulaValue {
  const { args } = ctx;
  if (args.length < 3 || args.length % 2 === 0) {
    throw new FormulaError('IFS requires an odd number of arguments (minimum 3)');
  }
  for (let i = 0; i < args.length - 1; i += 2) {
    const cond = ctx.evaluate(args[i]!);
    if (toBoolean(cond) === true) return ctx.evaluate(args[i + 1]!);
  }
  return ctx.evaluate(args[args.length - 1]!);
}

function assertCaseTypes(expr: FormulaValue, test: FormulaValue): void {
  if (typeof expr === 'boolean') throw new FormulaError("Incorrect argument type for function 'CASE()'. ");
  if (expr !== null && test !== null && operandType(expr) !== operandType(test)) {
    throw new FormulaError(`Incorrect parameter type for function 'CASE()'. Expected ${operandType(expr)}, received ${operandType(test)}`);
  }
}

function caseFn(ctx: FunctionContext): FormulaValue {
  const { args } = ctx;
  if (args.length < 4 || args.length % 2 !== 0)
    throw new FormulaError("Incorrect number of parameters for function 'CASE()'. Expected 4+, received " + args.length);
  const expr = ctx.evaluate(args[0]!);
  const last = args[0]!.type === 'NullLiteral' ? 0 : args.length - 1;
  for (let i = 1; i < last; i += 2) {
    const testVal = ctx.evaluate(args[i]!);
    assertCaseTypes(expr, testVal);
    if (ctx.equals(args[0]!, expr, args[i]!, testVal) === true) return ctx.evaluate(args[i + 1]!);
  }
  return ctx.evaluate(args[args.length - 1]!);
}

function andFn(ctx: FunctionContext): FormulaValue {
  const { args } = ctx;
  if (args.length < 1) throw new FormulaError("Incorrect number of parameters for function 'AND()'. Expected 1+, received " + args.length);
  for (const arg of args) {
    const val = ctx.evaluate(arg);
    const b = toBoolean(val);
    if (b === null || b === false) return false;
  }
  return true;
}

function orFn(ctx: FunctionContext): FormulaValue {
  const { args } = ctx;
  if (args.length < 1) throw new FormulaError("Incorrect number of parameters for function 'OR()'. Expected 1+, received " + args.length);
  for (const arg of args) {
    const val = ctx.evaluate(arg);
    const b = toBoolean(val);
    if (b === true) return true;
  }
  return false;
}

function notFn(ctx: FunctionContext): FormulaValue {
  const { args } = ctx;
  if (args.length !== 1) throw new FormulaError("Incorrect number of parameters for function 'NOT()'. Expected 1, received " + args.length);
  const val = ctx.evaluate(args[0]!);
  if (val === null) return null;
  const b = toBoolean(val);
  if (b === null) return null;
  return !b;
}

function isBlankFn(ctx: FunctionContext): FormulaValue {
  if (ctx.args.length !== 1)
    throw new FormulaError("Incorrect number of parameters for function 'ISBLANK()'. Expected 1, received " + ctx.args.length);
  const val = ctx.evaluate(ctx.args[0]!);
  return isBlank(val);
}

function isNumberFn(ctx: FunctionContext): FormulaValue {
  if (ctx.args.length !== 1)
    throw new FormulaError("Incorrect number of parameters for function 'ISNUMBER()'. Expected 1, received " + ctx.args.length);
  const val = ctx.evaluate(ctx.args[0]!);
  if (val === null) return false;
  if (typeof val === 'number') return true;
  if (typeof val === 'string') return !isNaN(Number(val)) && val.trim() !== '';
  return false;
}

function blankValueFn(ctx: FunctionContext): FormulaValue {
  const { args } = ctx;
  if (args.length !== 2)
    throw new FormulaError("Incorrect number of parameters for function 'BLANKVALUE()'. Expected 2, received " + args.length);
  const val = ctx.evaluate(args[0]!);
  if (!isBlank(val)) return val;
  return ctx.evaluate(args[1]!);
}

function nullValueFn(ctx: FunctionContext): FormulaValue {
  const { args } = ctx;
  if (args.length !== 2)
    throw new FormulaError("Incorrect number of parameters for function 'NULLVALUE()'. Expected 2, received " + args.length);
  const val = ctx.evaluate(args[0]!);
  const substitute = ctx.evaluate(args[1]!);
  if (typeof substitute === 'string') {
    if (val === null || val === '') return null;
    return val;
  }
  if (val !== null) return val;
  return substitute;
}

function ifErrorFn(ctx: FunctionContext): FormulaValue {
  const { args } = ctx;
  if (args.length !== 2)
    throw new FormulaError("Incorrect number of parameters for function 'IFERROR()'. Expected 2, received " + args.length);
  try {
    return ctx.evaluate(args[0]!);
  } catch (e) {
    if (e instanceof FormulaError) return ctx.evaluate(args[1]!);
    throw e;
  }
}

function isChangedFn(ctx: FunctionContext): FormulaValue {
  const { args } = ctx;
  if (args.length !== 1)
    throw new FormulaError("Incorrect number of parameters for function 'ISCHANGED()'. Expected 1, received " + args.length);
  const node = args[0]!;
  if (node.type !== 'FieldReference') {
    throw new FormulaError('ISCHANGED requires a field reference');
  }
  return !sameValue(ctx.evaluate(node), ctx.resolvePrior(node.parts));
}

function isNewFn(ctx: FunctionContext): FormulaValue {
  if (ctx.args.length !== 0)
    throw new FormulaError("Incorrect number of parameters for function 'ISNEW()'. Expected 0, received " + ctx.args.length);
  return ctx.context.isNew ?? false;
}

function isCloneFn(ctx: FunctionContext): FormulaValue {
  if (ctx.args.length !== 0)
    throw new FormulaError("Incorrect number of parameters for function 'ISCLONE()'. Expected 0, received " + ctx.args.length);
  return ctx.context.isClone ?? false;
}

function priorValueFn(ctx: FunctionContext): FormulaValue {
  const { args } = ctx;
  if (args.length !== 1)
    throw new FormulaError("Incorrect number of parameters for function 'PRIORVALUE()'. Expected 1, received " + args.length);
  const node = args[0]!;
  if (node.type !== 'FieldReference') {
    throw new FormulaError('PRIORVALUE requires a field reference');
  }
  return ctx.resolvePrior(node.parts);
}

export function registerLogicalFunctions(registry: FunctionRegistry): void {
  registry.register('IF', ifFn);
  registry.register('IFS', ifsFn);
  registry.register('CASE', caseFn);
  registry.register('AND', andFn);
  registry.register('OR', orFn);
  registry.register('NOT', notFn);
  registry.register('ISBLANK', isBlankFn);
  registry.register('ISNULL', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'ISNULL()'. Expected 1, received " + ctx.args.length);
    const val = ctx.evaluate(ctx.args[0]!);
    return val === null || val === undefined;
  });
  registry.register('ISNUMBER', isNumberFn);
  registry.register('BLANKVALUE', blankValueFn);
  registry.register('NULLVALUE', nullValueFn);
  registry.register('IFERROR', ifErrorFn);
  registry.register('ISCHANGED', isChangedFn);
  registry.register('ISNEW', isNewFn);
  registry.register('ISCLONE', isCloneFn);
  registry.register('PRIORVALUE', priorValueFn);
}
