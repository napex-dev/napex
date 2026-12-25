// The System class and its neighbours: System.debug and the like, Assert, LoggingLevel, Comparable, AccessLevel.
import { ApexException, NotImplementedError, defineNativeClasses, denotedType, double, formatType, isShortAndLongId, nullPointer, sameSecond, string,type NativeContext, type NativeMethod, type Value } from '@napex/apex-model';

const LOGGING_LEVELS = ['NONE', 'INTERNAL', 'FINEST', 'FINER', 'FINE', 'DEBUG', 'INFO', 'WARN', 'ERROR'];
const LOGGED_LEVELS = ['DEBUG', 'INFO', 'WARN', 'ERROR'];

const debug: NativeMethod[] = [
  {
    params: ['Object'],
    returns: 'void',
    impl: (ctx, [msg]) => ctx.debug('DEBUG', ctx.toString(msg!)),
  },
  {
    params: ['System.LoggingLevel', 'Object'],
    returns: 'void',
    impl: (ctx, [lvl, msg]) => {
      if (lvl === null || lvl === undefined) throw new NotImplementedError('System.debug with a null logging level', ctx.loc);
      const name = String((lvl as { t: 'Ref'; v: { native: { name: string } } }).v.native.name);
      if (LOGGED_LEVELS.includes(name)) ctx.debug(name, ctx.toString(msg!));
    },
  },
];

function fail(message: string, externalEntry = false): never {
  const error = new ApexException('System.AssertException', `Assertion Failed${message}`);
  error.externalEntry = externalEntry;
  throw error;
}

function assertEqual(ctx: NativeContext, args: Value[]): boolean {
  const e = args[0]!;
  const a = actualValue(args);
  if (e?.t !== 'String' || a?.t !== 'String') return sameSecond(e, a) ?? ctx.equals(e, a);
  return e.v === a.v || (isShortAndLongId(e.v, a.v) && [0, 1].some((i) => ctx.declaredType(args, i) === 'id'));
}

function actualValue(args: Value[]): Value {
  const e = args[0]!;
  const a = args[1]!;
  return e?.t === 'Double' && a?.t === 'Decimal' ? double(a.v.toNumber()) : a;
}

function notEqual(ctx: NativeContext, args: Value[], message?: Value): void {
  if (assertEqual(ctx, args)) fail(`${message === undefined ? '' : `: ${ctx.toString(message)}`}: Same value: ${ctx.toString(actualValue(args))}`);
}

function typeArg(ctx: NativeContext, t: Value | undefined): string {
  const denoted = t?.t === 'Ref' ? denotedType(t.v) : undefined;
  if (!denoted) throw new NotImplementedError('an Assert with a null Type', ctx.loc);
  return formatType(denoted);
}

function bool(ctx: NativeContext, c: Value | undefined): boolean {
  if (c === null || c === undefined) throw nullPointer();
  return (c as { v: boolean }).v;
}

function assertMethods(): Record<string, NativeMethod[]> {
  const before = (ctx: NativeContext, m: Value | undefined, detail: string) => fail(`${m === undefined ? '' : `: ${ctx.toString(m)}`}: ${detail}`);
  const after = (ctx: NativeContext, m: Value | undefined, detail: string) => fail(`: ${detail}${m === undefined ? '' : `: ${ctx.toString(m)}`}`, true);
  const plain = (ctx: NativeContext, m: Value | undefined) => fail(m === undefined ? '' : `: ${ctx.toString(m)}`, true);
  const both = (params: string[], impl: (ctx: NativeContext, args: Value[], m: Value | undefined) => void): NativeMethod[] => [
    { params, returns: 'void', impl: (ctx, args) => void impl(ctx, args, undefined) },
    { params: [...params, 'String'], returns: 'void', impl: (ctx, args) => void impl(ctx, args, args[params.length] ?? null) },
  ];
  return {
    areEqual: both(['Object', 'Object'], (ctx, args, m) => {
      if (!assertEqual(ctx, args)) before(ctx, m, `Expected: ${ctx.toString(args[0]!)}, Actual: ${ctx.toString(actualValue(args))}`);
    }),
    areNotEqual: both(['Object', 'Object'], (ctx, args, m) => {
      if (assertEqual(ctx, args)) before(ctx, m, `Same value: ${ctx.toString(actualValue(args))}`);
    }),
    isTrue: both(['Boolean'], (ctx, [c], m) => {
      if (!bool(ctx, c)) plain(ctx, m);
    }),
    isFalse: both(['Boolean'], (ctx, [c], m) => {
      if (bool(ctx, c)) plain(ctx, m);
    }),
    isNull: both(['Object'], (ctx, [v], m) => {
      if (v !== null && v !== undefined) after(ctx, m, 'Nullable object asserted with non null value');
    }),
    isNotNull: both(['Object'], (ctx, [v], m) => {
      if (v === null || v === undefined) after(ctx, m, 'Instance expected to be a non null value');
    }),
    fail: both([], (ctx, _, m) => after(ctx, m, 'Assertion failed')),
    isInstanceOfType: both(['Object', 'System.Type'], (ctx, [v, t], m) => {
      const name = typeArg(ctx, t);
      if (v === null || v === undefined || !ctx.instanceOf(v, name)) after(ctx, m, `The provided object is not an instance of class ${name}`);
    }),
    isNotInstanceOfType: both(['Object', 'System.Type'], (ctx, [v, t], m) => {
      const name = typeArg(ctx, t);
      if (v === null || v === undefined) throw new NotImplementedError('Assert.isNotInstanceOfType of null', ctx.loc);
      if (ctx.instanceOf(v, name)) after(ctx, m, `The provided object is an instance of class ${name}`);
    }),
  };
}

const custom = (ctx: NativeContext, msg: Value | undefined) => (msg === undefined || msg === null ? '' : `: ${ctx.toString(msg)}`);

function accessLevelString(mode: string): string {
  const other = mode === 'USER_MODE' ? 'SYSTEM_MODE' : 'USER_MODE';
  const inner = `AccessLevel:[SYSTEM_MODE=(already output), USER_MODE=(already output), currentAccessPermissions=${other}, permSetId=null]`;
  const fields = mode === 'USER_MODE' ? [`SYSTEM_MODE=${inner}`, 'USER_MODE=(already output)'] : ['SYSTEM_MODE=(already output)', `USER_MODE=${inner}`];
  return `AccessLevel:[${fields.join(', ')}, currentAccessPermissions=${mode}, permSetId=null]`;
}

export const systemClasses = defineNativeClasses({
  name: 'apex-classes/system',
  register(r) {
    r.defineClass('Assert', { namespace: 'System', statics: assertMethods() });

    r.defineClass('LoggingLevel', { namespace: 'System', enumValues: LOGGING_LEVELS });

    r.defineClass('Comparable', { namespace: 'System' });

    const levels = new Map<string, Value>();
    const level = (ctx: NativeContext, mode: string) => {
      if (!levels.has(mode)) levels.set(mode, ctx.newObject({ name: 'AccessLevel', args: [] }, { mode }));
      return levels.get(mode)!;
    };
    r.defineClass('AccessLevel', {
      namespace: 'System',
      properties: {
        USER_MODE: { type: 'System.AccessLevel', get: (ctx) => level(ctx, 'USER_MODE') },
        SYSTEM_MODE: { type: 'System.AccessLevel', get: (ctx) => level(ctx, 'SYSTEM_MODE') },
      },
      instance: {
        toString: { params: [], returns: 'String', impl: (_: NativeContext, self: Value) => string(accessLevelString((self as { t: 'Ref'; v: { native: { mode: string } } }).v.native.mode)) },
      },
    });

    r.defineClass('System', {
      statics: {
        debug,
        assert: [
          { params: ['Boolean'], returns: 'void', impl: (ctx, [c]) => void (bool(ctx, c) ? 0 : fail('')) },
          { params: ['Boolean', 'Object'], returns: 'void', impl: (ctx, [c, m]) => void (bool(ctx, c) ? 0 : fail(custom(ctx, m))) },
        ],
        assertNotEquals: [
          { params: ['Object', 'Object'], returns: 'void', impl: (ctx, args) => notEqual(ctx, args) },
          { params: ['Object', 'Object', 'Object'], returns: 'void', impl: (ctx, args) => notEqual(ctx, args, args[2] ?? null) },
        ],
        assertEquals: [
          {
            params: ['Object', 'Object'],
            returns: 'void',
            impl: (ctx, args) => void (assertEqual(ctx, args) || fail(`: Expected: ${ctx.toString(args[0]!)}, Actual: ${ctx.toString(actualValue(args))}`)),
          },
          {
            params: ['Object', 'Object', 'Object'],
            returns: 'void',
            impl: (ctx, args) =>
              void (assertEqual(ctx, args) || fail(`: ${ctx.toString(args[2]!)}: Expected: ${ctx.toString(args[0]!)}, Actual: ${ctx.toString(actualValue(args))}`)),
          },
        ],
      },
    });
  },
});
