// The System class and its neighbours: System.debug and the like, Assert, LoggingLevel, Comparable, AccessLevel.
import { ApexException, NotImplementedError, definePlugin, denotedType, double, formatType, isShortAndLongId, nullPointer, sameSecond, string,type NativeContext, type NativeMethod, type Value } from '@napex/plugin-api';

/** The org's order (ordinal 0 first): the case core/031. */
const LOGGING_LEVELS = ['NONE', 'INTERNAL', 'FINEST', 'FINER', 'FINE', 'DEBUG', 'INFO', 'WARN', 'ERROR'];
const LOGGED_LEVELS = ['DEBUG', 'INFO', 'WARN', 'ERROR'];

const debug: NativeMethod[] = [
  {
    params: ['Object'],
    returns: 'void',
    impl: (ctx, [msg]) => ctx.debug('DEBUG', ctx.toString(msg!)),
  },
  {
    // The log's level is DEBUG: FINE and below are dropped (case core/031).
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

/**
 * assertEquals uses equals(), not `==`: Strings compare case-sensitively
 * (conformance case core/020). A 15-character Id is its 18-character form
 * where either side is declared an Id (case tests/Tst_NpspAssertEquals).
 */
function assertEqual(ctx: NativeContext, args: Value[]): boolean {
  const e = args[0]!;
  const a = actualValue(args);
  if (e?.t !== 'String' || a?.t !== 'String') return sameSecond(e, a) ?? ctx.equals(e, a);
  return e.v === a.v || (isShortAndLongId(e.v, a.v) && [0, 1].some((i) => ctx.declaredType(args, i) === 'id'));
}

/** The actual value as it is compared and printed: against an expected Double a Decimal is a Double, at the top level only (case tests/Tst_NpspAssertEquals). */
function actualValue(args: Value[]): Value {
  const e = args[0]!;
  const a = args[1]!;
  return e?.t === 'Double' && a?.t === 'Decimal' ? double(a.v.toNumber()) : a;
}

/** A failing assertNotEquals reads as Assert.areNotEqual does (case tests/Tst_AssertMessages): the message first, then `Same value`. */
function notEqual(ctx: NativeContext, args: Value[], message?: Value): void {
  if (assertEqual(ctx, args)) fail(`${message === undefined ? '' : `: ${ctx.toString(message)}`}: Same value: ${ctx.toString(actualValue(args))}`);
}

/** The class a Type value names, as Assert's messages print it. */
function typeArg(ctx: NativeContext, t: Value | undefined): string {
  const denoted = t?.t === 'Ref' ? denotedType(t.v) : undefined;
  if (!denoted) throw new NotImplementedError('an Assert with a null Type', ctx.loc);
  return formatType(denoted);
}

function bool(ctx: NativeContext, c: Value | undefined): boolean {
  // Assert.isTrue(null) dereferences it (case assert/019).
  if (c === null || c === undefined) throw nullPointer();
  return (c as { v: boolean }).v;
}

/**
 * Assert (cases assert/*). A message goes before the detail for areEqual and
 * areNotEqual, after it for the rest.
 */
function assertMethods(): Record<string, NativeMethod[]> {
  const before = (ctx: NativeContext, m: Value | undefined, detail: string) => fail(`${m === undefined ? '' : `: ${ctx.toString(m)}`}: ${detail}`);
  // The platform raises these, so a test's stack starts at "External entry point"; areEqual and areNotEqual do not (case tests/Tst_AssertMessages).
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
      // A null is an instance of no type (case tests/Tst_AssertMessages: isInstanceOfTypeNull).
      if (v === null || v === undefined || !ctx.instanceOf(v, name)) after(ctx, m, `The provided object is not an instance of class ${name}`);
    }),
    isNotInstanceOfType: both(['Object', 'System.Type'], (ctx, [v, t], m) => {
      const name = typeArg(ctx, t);
      if (v === null || v === undefined) throw new NotImplementedError('Assert.isNotInstanceOfType of null', ctx.loc);
      if (ctx.instanceOf(v, name)) after(ctx, m, `The provided object is an instance of class ${name}`);
    }),
  };
}

/** The `: message` of System.assert; a null message is none (case tests/Tst_AssertMessages: assertFalseNullMsg). */
const custom = (ctx: NativeContext, msg: Value | undefined) => (msg === undefined || msg === null ? '' : `: ${ctx.toString(msg)}`);

/** How the org prints an AccessLevel (case objects/030): its statics, each printed once. */
function accessLevelString(mode: string): string {
  const other = mode === 'USER_MODE' ? 'SYSTEM_MODE' : 'USER_MODE';
  const inner = `AccessLevel:[SYSTEM_MODE=(already output), USER_MODE=(already output), currentAccessPermissions=${other}, permSetId=null]`;
  const fields = mode === 'USER_MODE' ? [`SYSTEM_MODE=${inner}`, 'USER_MODE=(already output)'] : ['SYSTEM_MODE=(already output)', `USER_MODE=${inner}`];
  return `AccessLevel:[${fields.join(', ')}, currentAccessPermissions=${mode}, permSetId=null]`;
}

export const systemPlugin = definePlugin({
  name: 'stdlib/system',
  register(r) {
    r.defineClass('Assert', { namespace: 'System', statics: assertMethods() });

    r.defineClass('LoggingLevel', { namespace: 'System', enumValues: LOGGING_LEVELS });

    // Limits.getLimitQueueableJobs: 50 in a test method (case core/032), 1 in a Queueable or finalizer (tests/Tst_Finalizer); see async.ts.

    // A user class may implement it; List.sort() calls compareTo (case objects/030).
    r.defineClass('Comparable', { namespace: 'System' });

    // AccessLevel.USER_MODE and SYSTEM_MODE: objects compared by identity (case objects/030).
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
