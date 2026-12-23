// FormulaEval: `Formula.builder()` and the FormulaInstance it builds (cases formulaeval/*, issue #318). A formula over an SObject or over a global Apex class is checked when built (formula-validate.ts) and evaluated by the formula engine through the path formula fields use (formula-eval.ts).

import { isDate, isDateOnly, isSfTime, toText, type FormulaValue } from '@napex/formula';
import {
  ApexException,
  Decimal,
  NotImplementedError,
  boolean,
  datetimeValue,
  decimal,
  definePlugin,
  denotedType,
  double,
  integer,
  long,
  sobjectOf,
  string,
  timeValue,
  nativeState as stateOf,
  type ApexObject,
  type ApexType,
  type FieldDescribe,
  type NativeContext,
  type NativeInstanceMethod,
  type SObjectDescribe,
  type Value,
} from '@napex/plugin-api';
import { evaluateRaw, type FormulaSource, type RawResult } from './formula-eval.ts';
import { sobjectSource } from './formula.ts';
import { apexContext, apexSource, type ApexContext } from './formula-apex-type.ts';
import { validateFormula, type ReturnKind, type Root } from './formula-validate.ts';

const RETURN_KINDS: ReturnKind[] = ['ID', 'INTEGER', 'LONG', 'DECIMAL', 'DOUBLE', 'BOOLEAN', 'TIME', 'DATE', 'DATETIME', 'STRING'];
const GLOBALS = ['SYSTEM', 'LABEL', 'USER', 'USER_ROLE', 'PROFILE', 'ORGANIZATION', 'SETUP', 'PERMISSION', 'CUSTOM_METADATA'];

const BUILDER = { name: 'FormulaEval.FormulaBuilder', args: [] };
const INSTANCE = { name: 'FormulaEval.FormulaInstance', args: [] };

/** What a formula is evaluated over: an SObject type, or a global class. */
type Context = { kind: 'sobject'; type: ApexType; describe: SObjectDescribe } | { kind: 'apex'; type: ApexType; apex: ApexContext };

interface BuilderState {
  type?: ApexType;
  returnKind?: ReturnKind;
  formula?: string;
  template: boolean;
  globals: ApexObject[];
}

/** A formula to evaluate: the field the engine reads its text from, as a formula field's. */
interface Part {
  field: FieldDescribe;
}

interface InstanceState {
  context: Context;
  returnKind: ReturnKind;
  /** A template is text around `{!formula}` merge fields; a plain formula has one part and no text. */
  segments: (string | Part)[];
  referenced: string[];
}

const illegalArgument = (message: string) => new ApexException('System.IllegalArgumentException', message);

function contextOf(ctx: NativeContext, type: ApexType): Context {
  const global = ctx.classIsGlobal(type);
  if (global === undefined) {
    const describe = ctx.sobject(type.name);
    if (!describe) throw new NotImplementedError(`FormulaEval over the type ${type.name}, which is neither an SObject nor an Apex class`, ctx.loc);
    return { kind: 'sobject', type, describe };
  }
  if (!global) throw new ApexException('System.FormulaValidationException', 'context type must be global');
  return { kind: 'apex', type, apex: apexContext(ctx, type) };
}

const rootOf = (context: Context): Root => (context.kind === 'sobject' ? { describe: context.describe } : { describe: context.apex.describe, unreadable: context.apex.unreadable });

const formulaField = (formula: string): FieldDescribe => ({ name: 'Formula', type: 'string', formula });

/** The text and `{!merge fields}` of a template. */
function templateSegments(text: string): (string | { formula: string })[] {
  return text.split(/\{!([^}]*)\}/).map((piece, i) => (i % 2 ? { formula: piece } : piece));
}

function buildInstance(ctx: NativeContext, b: BuilderState): InstanceState {
  if (!b.type || !b.returnKind || b.formula === undefined) throw illegalArgument('build() can be called only after all three required methods: withFormula(), withReturnType() and withType() have been called');
  const context = contextOf(ctx, b.type);
  const root = rootOf(context);
  const pieces = b.template ? templateSegments(b.formula) : [{ formula: b.formula }];
  if (b.template && b.returnKind !== 'STRING') throw new NotImplementedError(`FormulaEval: a template with the return type ${b.returnKind}`, ctx.loc);
  const referenced: string[] = [];
  const segments = pieces.map((piece) => {
    if (typeof piece === 'string') return piece;
    const refs = validateFormula(ctx, root, piece.formula, b.template ? undefined : b.returnKind);
    const usesGlobal = Object.keys(refs.globals).length || refs.customMetadata.length || refs.customLabels.length || refs.customSettings.length || refs.customPermissions.length;
    if (usesGlobal && !b.globals.length) throw new NotImplementedError('FormulaEval: a formula that reads a global the builder did not enable with withGlobalVariables', ctx.loc);
    referenced.push(...refs.objectFields);
    return { field: formulaField(piece.formula) };
  });
  return { context, returnKind: b.returnKind, segments, referenced };
}

/** The values a formula reads, from the object it is evaluated over; undefined for an SObject of another type, which evaluates to null (case formulaeval/012). */
function sourceOf(ctx: NativeContext, context: Context, arg: Exclude<Value, null>): FormulaSource | undefined {
  if (context.kind === 'sobject') {
    const record = arg.t === 'Ref' ? sobjectOf(arg.v) : undefined;
    if (!record) throw new NotImplementedError(`FormulaEval.FormulaInstance.evaluate of a value that is no SObject, for a formula over ${context.type.name}`, ctx.loc);
    return record.describe.name.toLowerCase() === context.describe.name.toLowerCase() ? sobjectSource(ctx, record) : undefined;
  }
  if (arg.t !== 'Ref' || !ctx.instanceOf(arg, context.type.name)) throw new NotImplementedError(`FormulaEval.FormulaInstance.evaluate of a value that is not a ${context.type.name}`, ctx.loc);
  return apexSource(ctx, context.apex, arg.v);
}

function rawOf(ctx: NativeContext, src: FormulaSource, part: Part): RawResult {
  const raw = evaluateRaw(ctx, src, part.field, 0, { what: 'FormulaEval formula' });
  if (raw.failed) throw new NotImplementedError('FormulaEval.FormulaInstance.evaluate of a formula that fails at run time (division by zero, an invalid date...)', ctx.loc);
  return raw;
}

const mismatch = (ctx: NativeContext, kind: ReturnKind, r: FormulaValue | undefined): never => {
  throw new NotImplementedError(`FormulaEval: a ${typeof r} result for the return type ${kind}`, ctx.loc);
};

/**
 * The Decimal the org computes for a number the engine computed in doubles, where the two agree (case formulaeval/019): a number with a fraction and at most 14 significant digits.
 * Not recorded, so undefined: a whole number (the org's scale is 1 for a field's product, 0 for a literal, cases 021) and the org's repeating decimals (2 / 3 is 32 digits, case 020), which a double does not hold.
 */
function shortDecimal(n: number): Decimal | undefined {
  const text = Number(n.toPrecision(15)).toString();
  if (/e/i.test(text) || !text.includes('.') || text.replace(/^-/, '').replace('.', '').replace(/^0+/, '').length >= 15) return undefined;
  return Decimal.parse(text);
}

/** The result as Apex gets it. INTEGER and LONG cut the fraction off (case formulaeval/018); a DATE result is a Datetime at midnight GMT (case formulaeval/005). */
function resultValue(ctx: NativeContext, kind: ReturnKind, r: FormulaValue | undefined): Value {
  if (r === null || r === undefined) return null;
  const number = typeof r === 'number' && Number.isFinite(r) ? r : undefined;
  switch (kind) {
    case 'BOOLEAN':
      return typeof r === 'boolean' ? boolean(r) : mismatch(ctx, kind, r);
    case 'STRING':
      return typeof r === 'string' && r !== '' ? string(r) : mismatch(ctx, kind, r);
    case 'INTEGER':
      return number !== undefined ? integer(Math.trunc(number)) : mismatch(ctx, kind, r);
    case 'LONG':
      return number !== undefined ? long(BigInt(Math.trunc(number))) : mismatch(ctx, kind, r);
    case 'DECIMAL': {
      const exact = number === undefined ? undefined : shortDecimal(number);
      return exact ? decimal(exact) : mismatch(ctx, kind, r);
    }
    case 'DOUBLE':
      return typeof r === 'number' ? double(r) : mismatch(ctx, kind, r);
    case 'DATE':
      return isDate(r) && isDateOnly(r) ? datetimeValue(r.getTime()) : mismatch(ctx, kind, r);
    case 'DATETIME':
      return isDate(r) && !isDateOnly(r) ? datetimeValue(r.getTime()) : mismatch(ctx, kind, r);
    case 'TIME':
      return isSfTime(r) ? timeValue(r.timeInMillis) : mismatch(ctx, kind, r);
    case 'ID':
      return mismatch(ctx, kind, r);
  }
}

function evaluateInstance(ctx: NativeContext, inst: InstanceState, arg: Value): Value {
  if (arg === null) throw illegalArgument('evaluate method parameter cannot be null');
  const src = sourceOf(ctx, inst.context, arg);
  if (!src) return null;
  const parts = inst.segments.filter((s): s is Part => typeof s !== 'string');
  if (inst.segments.length === 1 && parts.length === 1) return resultValue(ctx, inst.returnKind, rawOf(ctx, src, parts[0]!).result);
  return string(inst.segments.map((s) => (typeof s === 'string' ? s : mergedText(ctx, rawOf(ctx, src, s).result))).join(''));
}

/** A merge field's text in a template. One that is blank is not recorded. */
function mergedText(ctx: NativeContext, r: FormulaValue | undefined): string {
  const text = r === null || r === undefined ? null : toText(r);
  if (text === null) throw new NotImplementedError('FormulaEval: a template merge field that is blank', ctx.loc);
  return text;
}

function referencedFields(ctx: NativeContext, inst: InstanceState): Value {
  const set = ctx.construct({ name: 'Set', args: [{ name: 'String', args: [] }] }, []);
  for (const name of inst.referenced) ctx.call(set, 'add', [string(name)]);
  return set;
}

const instanceMethod = (params: string[], returns: string, impl: NativeInstanceMethod['impl']): NativeInstanceMethod => ({ params, returns, impl });

/** A builder method that records one setting and gives the builder back, so calls chain. */
const setting = (params: string[], set: (ctx: NativeContext, b: BuilderState, args: Value[]) => void): NativeInstanceMethod =>
  instanceMethod(params, 'FormulaEval.FormulaBuilder', (ctx, self, args) => {
    set(ctx, stateOf<BuilderState>(self), args);
    return self;
  });

function typeArgument(ctx: NativeContext, v: Value | undefined): ApexType {
  const type = v?.t === 'Ref' ? denotedType(v.v) : undefined;
  if (!type) throw new NotImplementedError('FormulaEval.FormulaBuilder.withType(null)', ctx.loc);
  return type;
}

function returnKindArgument(ctx: NativeContext, v: Value | undefined): ReturnKind {
  const name = v?.t === 'Ref' ? ctx.enumName(v.v) : undefined;
  const kind = RETURN_KINDS.find((k) => k === name);
  if (!kind) throw new NotImplementedError('FormulaEval.FormulaBuilder.withReturnType(null)', ctx.loc);
  return kind;
}

function formulaArgument(ctx: NativeContext, v: Value | undefined): string {
  if (v?.t !== 'String') throw new NotImplementedError('FormulaEval.FormulaBuilder.withFormula(null)', ctx.loc);
  if (v.v === '') throw illegalArgument('Formula text cannot be null or empty');
  return v.v;
}

const builderMethods: Record<string, NativeInstanceMethod> = {
  withType: setting(['System.Type'], (ctx, b, [t]) => void (b.type = typeArgument(ctx, t))),
  withReturnType: setting(['FormulaEval.FormulaReturnType'], (ctx, b, [k]) => void (b.returnKind = returnKindArgument(ctx, k))),
  withFormula: setting(['String'], (ctx, b, [f]) => void (b.formula = formulaArgument(ctx, f))),
  parseAsTemplate: setting(['Boolean'], (ctx, b, [on]) => {
    if (on?.t !== 'Boolean') throw new NotImplementedError('FormulaEval.FormulaBuilder.parseAsTemplate(null)', ctx.loc);
    b.template = on.v;
  }),
  withGlobalVariables: setting(['List<FormulaEval.FormulaGlobal>'], (ctx, b, [list]) => {
    if (list?.t !== 'Ref') throw new NotImplementedError('FormulaEval.FormulaBuilder.withGlobalVariables(null)', ctx.loc);
    b.globals = (list.v.native as { items: Value[] }).items.flatMap((v) => (v?.t === 'Ref' ? [v.v] : []));
  }),
  build: instanceMethod([], 'FormulaEval.FormulaInstance', (ctx, self) => ctx.newObject(INSTANCE, buildInstance(ctx, stateOf<BuilderState>(self)))),
};

const instanceMethods: Record<string, NativeInstanceMethod> = {
  evaluate: instanceMethod(['Object'], 'Object', (ctx, self, [arg]) => evaluateInstance(ctx, stateOf<InstanceState>(self), arg ?? null)),
  getReferencedFields: instanceMethod([], 'Set<String>', (ctx, self) => referencedFields(ctx, stateOf<InstanceState>(self))),
};

export const formulaBuilderPlugin = definePlugin({
  name: 'stdlib/formula-builder',
  register(r) {
    r.defineClass('Formula', {
      namespace: 'System',
      statics: {
        builder: { params: [], returns: 'FormulaEval.FormulaBuilder', impl: (ctx) => ctx.newObject(BUILDER, { template: false, globals: [] } satisfies BuilderState) },
      },
    });
    r.defineClass('FormulaEval.FormulaBuilder', { namespace: 'System', instance: builderMethods });
    r.defineClass('FormulaEval.FormulaInstance', { namespace: 'System', instance: instanceMethods });
    r.defineClass('FormulaEval.FormulaReturnType', { namespace: 'System', enumValues: RETURN_KINDS });
    r.defineClass('FormulaEval.FormulaGlobal', { namespace: 'System', enumValues: GLOBALS });
  },
});
