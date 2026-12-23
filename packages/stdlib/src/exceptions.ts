// Exception and the System exception classes (docs/explanation/design/language.md). An exception's
// state lives in its `native` slot; user classes that extend Exception share it.

import {
  ApexException,
  NotImplementedError,
  defaultObjectString,
  definePlugin,
  integer,
  string,
  type ApexObject,
  type NativeContext,
  type NativeInstanceMethod,
  type StackFrame,
  type Value,
} from '@napex/plugin-api';
import type { DmlRow } from './order-of-execution/index.ts';
import { statusCode } from './database-results.ts';

interface ExceptionState {
  message: string | null;
  cause: Value;
  /** Where the object was constructed (or raised); null when the org reports no line. */
  line: number | null;
  stack: StackFrame[];
  /** Raised by the platform, not constructed by Apex code: changes the debug format (exceptions/009, 023). */
  raised: boolean;
  /** What the platform raised it with beyond the message: a DmlException's failed rows. */
  data?: unknown;
  /** The argument of an AuraHandledException's constructor. */
  given?: string | null;
}

/** What an exception object holds: its message now, what an AuraHandledException was made with, and a DmlException's failed rows. */
export function exceptionDetails(obj: ApexObject): { message: string | null; given: string | null; rows: DmlRow[] } {
  const s = state({ t: 'Ref', v: obj });
  return { message: s.message, given: s.given ?? null, rows: (s.data as DmlRow[] | undefined) ?? [] };
}

/** The message of an exception constructed without one (exceptions/008, 028). */
const SCRIPT_THROWN = 'Script-thrown exception';

/**
 * System exceptions that are plain subclasses of Exception. Add one only with
 * the behaviour it is known to have; DmlException, for example, has methods of
 * its own.
 */
const SYSTEM_EXCEPTIONS = [
  'AssertException',
  'SecurityException',
  'AsyncException',
  'CalloutException',
  'DuplicateMessageException',
  'EmailException',
  'EmailTemplateRenderException',
  'HandledException',
  'NoAccessException',
  'FinalException',
  'FlowException',
  'FormulaValidationException',
  'IllegalArgumentException',
  'InvalidHeaderException',
  'InvalidParameterValueException',
  'JSONException',
  'LimitException',
  'ListException',
  'MathException',
  'NoDataFoundException',
  'NoSuchElementException',
  'NullPointerException',
  'QueryException',
  'SearchException',
  'SObjectException',
  'RequiredFeatureMissingException',
  'StringException',
  'TypeException',
  'UnexpectedException',
  'XmlException',
];
const SYSTEM_NAMES = new Set(['exception', 'dmlexception', 'aurahandledexception', ...SYSTEM_EXCEPTIONS.map((n) => n.toLowerCase())]);

function state(self: Value): ExceptionState {
  const s = (self as { t: 'Ref'; v: ApexObject }).v.native as ExceptionState | undefined;
  if (!s) throw new Error(`exception object without state: ${(self as { v: ApexObject }).v.type.name}`);
  return s;
}

/** "System.ListException" for system classes, the qualified user class name otherwise (exceptions/001, 015). */
function typeName(obj: ApexObject): string {
  // The org names this one with a lowercase namespace (cases compression/004).
  if (obj.type.name.toLowerCase() === 'zipexception') return 'compression.ZipException';
  return SYSTEM_NAMES.has(obj.type.name.toLowerCase()) ? `System.${obj.type.name}` : obj.type.name;
}

function init(ctx: NativeContext, self: ApexObject, message: string | null, cause: Value) {
  const s: ExceptionState = { message, cause, line: ctx.loc.line, stack: ctx.callStack(), raised: false };
  self.native = s;
}

const text = (v: Value | undefined): string | null => (v?.t === 'String' ? v.v : null);

const method = (params: string[], returns: string, impl: NativeInstanceMethod['impl']): NativeInstanceMethod => ({ params, returns, impl });

export const exceptionsPlugin = definePlugin({
  name: 'stdlib/exceptions',
  register(r) {
    r.defineClass('Exception', {
      namespace: 'System',
      extensible: true,
      constructors: [
        { params: [], impl: (ctx, self) => init(ctx, self, SCRIPT_THROWN, null) },
        { params: ['String'], impl: (ctx, self, [m]) => init(ctx, self, text(m), null) },
        // The cause's message is not used (exceptions/008).
        { params: ['Exception'], impl: (ctx, self, [c]) => init(ctx, self, SCRIPT_THROWN, c ?? null) },
        { params: ['String', 'Exception'], impl: (ctx, self, [m, c]) => init(ctx, self, text(m), c ?? null) },
      ],
      raised(ctx, self, error) {
        const s: ExceptionState = { message: error.message, cause: null, line: error.loc?.line ?? null, stack: ctx.callStack(), raised: true, data: error.data };
        self.native = s;
      },
      instance: {
        getMessage: method([], 'String', (_, self) => {
          const m = state(self).message;
          return m === null ? null : string(m);
        }),
        setMessage: method(['String'], 'void', (_, self, [m]) => void (state(self).message = text(m))),
        getTypeName: method([], 'String', (_, self) => string(typeName((self as { v: ApexObject }).v))),
        getLineNumber: method([], 'Integer', (ctx, self) => {
          const line = state(self).line;
          if (line === null) throw new NotImplementedError('getLineNumber() of an exception the org reports without a line', ctx.loc);
          return integer(line);
        }),
        getCause: method([], 'Exception', (_, self) => state(self).cause),
        initCause: method(['Exception'], 'Exception', (ctx, self, [c]) => {
          const s = state(self);
          if (s.cause !== null) throw new NotImplementedError('initCause() on an exception that already has a cause', ctx.loc);
          s.cause = c ?? null;
          return self;
        }),
        // Innermost frame first; Apex always prints column 1 (exceptions/026).
        getStackTraceString: method([], 'String', (ctx, self) => {
          const frames = state(self).stack;
          if (frames.some((f) => f.name === null && !f.system)) {
            throw new NotImplementedError('getStackTraceString() through a constructor, accessor or script method', ctx.loc);
          }
          return string(frames.map((f) => (f.system ? '(System Code)' : `${f.name}: line ${f.line}, column 1`)).join('\n'));
        }),
        toString: method([], 'String', (ctx, self) => {
          const s = state(self);
          const obj = (self as { v: ApexObject }).v;
          const head = s.raised ? typeName(obj) : defaultObjectString(obj, (v) => ctx.toString(v));
          return string(`${head}: ${s.message ?? 'null'}`);
        }),
      },
    });
    for (const name of SYSTEM_EXCEPTIONS) r.defineClass(name, { namespace: 'System', superclass: 'Exception' });

    // Only constructible from a test (or Aura/Visualforce): anywhere else the constructor is a LimitException (exceptions/040-045,
    // tests/Tst_Aura). The message given is ignored until setMessage, which rejects null; a component is sent it (aura-errors.ts).
    r.defineClass('AuraHandledException', {
      namespace: 'System',
      superclass: 'Exception',
      exactConstructors: true,
      constructors: [
        {
          params: ['String'],
          impl: (ctx, self, [m]) => {
            const aura = ctx.runningLive?.() === true && ctx.asyncKind() === null;
            if (!ctx.runningTest() && !aura) throw new ApexException('System.LimitException', 'Can only throw this exception type from VisualForce or Aura context');
            init(ctx, self, SCRIPT_THROWN, null);
            const made = state({ t: 'Ref', v: self });
            made.raised = true; // toString prints the qualified type (tests/Tst_Aura)
            made.given = text(m);
          },
        },
      ],
      instance: {
        setMessage: method(['String'], 'void', (_, self, [m]) => {
          if (m?.t !== 'String') throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
          state(self).message = m.v;
        }),
      },
    });

    // The rows a failed DML operation reports (cases dml/004, 011). One constructed by Apex code has none.
    const rows = (self: Value): DmlRow[] => (state(self).data as DmlRow[] | undefined) ?? [];
    const row = (ctx: NativeContext, self: Value, i: Value | undefined): DmlRow => {
      const n = i?.t === 'Integer' ? i.v : -1;
      const found = rows(self)[n];
      if (!found) throw new NotImplementedError(`DmlException row ${n} of ${rows(self).length}`, ctx.loc);
      return found;
    };
    const list = (ctx: NativeContext, xs: string[]) => {
      const l = ctx.construct({ name: 'List', args: [{ name: 'String', args: [] }] }, []);
      for (const x of xs) ctx.call(l, 'add', [string(x)]);
      return l;
    };
    r.defineClass('DmlException', {
      namespace: 'System',
      superclass: 'Exception',
      instance: {
        getNumDml: method([], 'Integer', (_, self) => integer(rows(self).length)),
        getDmlIndex: method(['Integer'], 'Integer', (ctx, self, [i]) => integer(row(ctx, self, i).index)),
        getDmlId: method(['Integer'], 'String', (ctx, self, [i]) => {
          const id = row(ctx, self, i).id;
          return id === null ? null : string(id);
        }),
        getDmlMessage: method(['Integer'], 'String', (ctx, self, [i]) => string(row(ctx, self, i).message)),
        getDmlStatusCode: method(['Integer'], 'String', (ctx, self, [i]) => string(row(ctx, self, i).code)),
        getDmlType: method(['Integer'], 'StatusCode', (ctx, self, [i]) => statusCode(ctx, row(ctx, self, i).code)),
        getDmlFieldNames: method(['Integer'], 'List<String>', (ctx, self, [i]) => list(ctx, row(ctx, self, i).fields)),
      },
    });
  },
});
