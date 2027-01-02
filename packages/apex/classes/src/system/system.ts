// The System class and its neighbours: System.debug and the like, Assert, LoggingLevel, Comparable, AccessLevel.
import { ApexException, NotImplementedError, defineNativeClasses, denotedType, double, enumConstant, formatType, idFromText, idValue, idsBesideTexts, integer, isId, isIdText, nullArgumentAt, nullPointer, boolean, readAsIds, runtimeTypeName, sameBoxed, string, type ApexObject, type NativeContext, type NativeMethod, uncatchableException, type Value } from '@napex/apex-model';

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

interface Compared {
  same: boolean;
  expected: Value;
  actual: Value;
}

function compare(ctx: NativeContext, args: Value[], throwsOnBadText: boolean): Compared {
  const expected = args[0]!;
  const actual = args[1]!;
  if (expected !== null && actual !== null && (isId(expected) || isId(actual))) return compareId(ctx, expected, actual, throwsOnBadText);
  if (expected?.t === 'Double' && actual?.t === 'Decimal') return compare(ctx, [expected, double(actual.v.toNumber())], throwsOnBadText);
  const collections = idsBesideTexts(expected, actual) ?? idsBesideTexts(actual, expected);
  if (collections === 'Set') throw incompatible(ctx, expected!, actual!);
  if (throwsOnBadText && idsBesideTexts(expected, actual) === 'List') readAsIds(ctx.items(actual)!);
  const same = expected?.t === 'String' && actual?.t === 'String' ? expected.v === actual.v : (sameBoxed(expected, actual) ?? ctx.equals(expected, actual));
  return { same, expected, actual };
}

function incompatible(ctx: NativeContext, expected: Exclude<Value, null>, actual: Exclude<Value, null>): ApexException {
  const name = (v: Exclude<Value, null>) => (v.t === 'Ref' && enumConstant(v.v) ? ctx.qualifiedTypeName(v.v) : runtimeTypeName(v));
  return new ApexException('System.TypeException', `Comparison arguments must be compatible types: ${name(expected)}, ${name(actual)}`);
}

function compareId(ctx: NativeContext, expected: Exclude<Value, null>, actual: Exclude<Value, null>, throwsOnBadText: boolean): Compared {
  if (expected.t !== 'String' || actual.t !== 'String') throw incompatible(ctx, expected, actual);
  if (throwsOnBadText && expected.v === actual.v) return { same: true, expected, actual };
  if (!throwsOnBadText && expected.v !== actual.v && !(isIdText(expected.v) && isIdText(actual.v))) return { same: false, expected, actual };
  const [x, y] = [idFromText(expected.v), idFromText(actual.v)];
  return { same: x === y, expected: idValue(x), actual: idValue(y) };
}

function messageArgument(message: Value | undefined): void {
  if (message === null) throw nullArgumentAt(3);
}

function messageParameter(message: Value | undefined): void {
  if (message === null) throw new ApexException('System.NullPointerException', 'Message parameter cannot be null');
}

function messageOfTypeCheck(message: Value | undefined): void {
  if (message === null) throw uncatchableException('System.UnexpectedException', 'Salesforce System Error: 0-0 (0) (0)');
}

function assertEquals(ctx: NativeContext, args: Value[], message: Value | undefined, failed: (expected: string, actual: string) => void): void {
  messageArgument(message);
  const { same, expected, actual } = compare(ctx, args, true);
  if (!same) failed(ctx.toString(expected), ctx.toString(actual));
}

function assertNotEquals(ctx: NativeContext, args: Value[], message: Value | undefined, failed: (actual: string) => void): void {
  messageArgument(message);
  const { same, actual } = compare(ctx, args, false);
  if (same) failed(ctx.toString(actual));
}

const notEqual = (ctx: NativeContext, args: Value[], message?: Value): void =>
  assertNotEquals(ctx, args, message, (actual) => fail(`${message === undefined ? '' : `: ${ctx.toString(message)}`}: Same value: ${actual}`));

function typeArg(ctx: NativeContext, t: Value | undefined, message: Value | undefined): string {
  const denoted = t?.t === 'Ref' ? denotedType(t.v) : undefined;
  if (!denoted && message === null) throw nullPointer();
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
    areEqual: both(['Object', 'Object'], (ctx, args, m) => assertEquals(ctx, args, m, (expected, actual) => before(ctx, m, `Expected: ${expected}, Actual: ${actual}`))),
    areNotEqual: both(['Object', 'Object'], (ctx, args, m) => assertNotEquals(ctx, args, m, (actual) => before(ctx, m, `Same value: ${actual}`))),
    isTrue: both(['Boolean'], (ctx, [c], m) => {
      const holds = bool(ctx, c);
      messageParameter(m);
      if (!holds) plain(ctx, m);
    }),
    isFalse: both(['Boolean'], (ctx, [c], m) => {
      const holds = !bool(ctx, c);
      messageParameter(m);
      if (!holds) plain(ctx, m);
    }),
    isNull: both(['Object'], (ctx, [v], m) => {
      messageParameter(m);
      if (v !== null && v !== undefined) after(ctx, m, 'Nullable object asserted with non null value');
    }),
    isNotNull: both(['Object'], (ctx, [v], m) => {
      messageParameter(m);
      if (v === null || v === undefined) after(ctx, m, 'Instance expected to be a non null value');
    }),
    fail: both([], (ctx, _, m) => {
      messageParameter(m);
      after(ctx, m, 'Assertion failed');
    }),
    isInstanceOfType: both(['Object', 'System.Type'], (ctx, [v, t], m) => {
      const name = typeArg(ctx, t, m);
      messageOfTypeCheck(m);
      if (v === null || v === undefined || !ctx.instanceOf(v, name)) after(ctx, m, `The provided object is not an instance of class ${name}`);
    }),
    isNotInstanceOfType: both(['Object', 'System.Type'], (ctx, [v, t], m) => {
      const name = typeArg(ctx, t, m);
      messageOfTypeCheck(m);
      if (v === null || v === undefined) throw new NotImplementedError('Assert.isNotInstanceOfType of null', ctx.loc);
      if (ctx.instanceOf(v, name)) after(ctx, m, `The provided object is an instance of class ${name}`);
    }),
  };
}

const custom = (ctx: NativeContext, msg: Value | undefined) => (msg === undefined || msg === null ? '' : `: ${ctx.toString(msg)}`);

interface AccessLevel {
  mode: string;
  copied?: true;
}

function accessLevelString(mode: string, copied: boolean): string {
  const shown = (current: string, system: string, user: string) => `AccessLevel:[SYSTEM_MODE=${system}, USER_MODE=${user}, currentAccessPermissions=${current}, permSetId=null]`;
  const seen = '(already output)';
  if (copied) return shown(mode, shown('SYSTEM_MODE', seen, shown('USER_MODE', seen, seen)), seen);
  const other = shown(mode === 'USER_MODE' ? 'SYSTEM_MODE' : 'USER_MODE', seen, seen);
  return mode === 'USER_MODE' ? shown(mode, other, seen) : shown(mode, seen, other);
}

function sameLevel(ctx: NativeContext, self: Value, other: Value | undefined): boolean {
  if (other?.t !== 'Ref') throw new NotImplementedError('AccessLevel.equals(null)', ctx.loc);
  return (self as { v: ApexObject }).v === other.v;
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
      copy: (_, self) => ({ ...(self.native as AccessLevel), copied: true }),
      instance: {
        equals: { params: ['System.AccessLevel'], returns: 'Boolean', impl: (ctx, self, [other]) => boolean(sameLevel(ctx, self, other)) },
        toString: {
          params: [],
          returns: 'String',
          impl: (_: NativeContext, self: Value) => {
            const { mode, copied } = (self as { t: 'Ref'; v: { native: AccessLevel } }).v.native;
            return string(accessLevelString(mode, copied === true));
          },
        },
      },
    });

    r.defineClass('System', {
      statics: {
        debug,
        equals: { params: ['Object', 'Object'], returns: 'Boolean', impl: (ctx, [a, b]) => boolean(ctx.systemEquals(a!, b!)) },
        hashCode: { params: ['Object'], returns: 'Integer', impl: (ctx, [v]) => integer(ctx.systemHashCode(v!)) },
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
            impl: (ctx, args) => assertEquals(ctx, args, undefined, (expected, actual) => fail(`: Expected: ${expected}, Actual: ${actual}`)),
          },
          {
            params: ['Object', 'Object', 'Object'],
            returns: 'void',
            impl: (ctx, args) => assertEquals(ctx, args, args[2] ?? null, (expected, actual) => fail(`: ${ctx.toString(args[2]!)}: Expected: ${expected}, Actual: ${actual}`)),
          },
        ],
      },
    });
  },
});
