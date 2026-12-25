// Exception and the System exception classes; state lives in the `native` slot, shared by user classes that extend Exception.
import { statusCode } from '../database/database-results.ts';
import {
  ApexException,
  NotImplementedError,
  defaultObjectString,
  defineNativeClasses,
  integer,
  string,
  type ApexObject,
  type NativeContext,
  type NativeInstanceMethod,
  type StackFrame,
  type Value,
  stringIn,
} from '@napex/apex-model';
import { runningJobKind } from '@napex/org/records';
import { orgRun } from '../apex-host/index.ts';
import type { DmlRow } from '@napex/org/saving';

interface ExceptionState {
  message: string | null;
  cause: Value;
  line: number | null;
  stack: StackFrame[];
  raised: boolean;
  data?: unknown;
  given?: string | null;
  noApexFrame?: boolean;
}

export function exceptionDetails(obj: ApexObject): { message: string | null; given: string | null; rows: DmlRow[] } {
  const s = state({ t: 'Ref', v: obj });
  return { message: s.message, given: s.given ?? null, rows: (s.data as DmlRow[] | undefined) ?? [] };
}

const SCRIPT_THROWN = 'Script-thrown exception';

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
function state(self: Value): ExceptionState {
  const s = (self as { t: 'Ref'; v: ApexObject }).v.native as ExceptionState | undefined;
  if (!s) throw new Error(`exception object without state: ${(self as { v: ApexObject }).v.type.name}`);
  return s;
}

function init(ctx: NativeContext, self: ApexObject, message: string | null, cause: Value) {
  const s: ExceptionState = { message, cause, line: ctx.loc.line, stack: ctx.callStack(), raised: false };
  self.native = s;
}


const method = (params: string[], returns: string, impl: NativeInstanceMethod['impl']): NativeInstanceMethod => ({ params, returns, impl });

export const exceptionsClasses = defineNativeClasses({
  name: 'apex-classes/exceptions',
  register(r) {
    r.defineClass('Exception', {
      namespace: 'System',
      extensible: true,
      constructors: [
        { params: [], impl: (ctx, self) => init(ctx, self, SCRIPT_THROWN, null) },
        { params: ['String'], impl: (ctx, self, [m]) => init(ctx, self, stringIn(m), null) },
        { params: ['Exception'], impl: (ctx, self, [c]) => init(ctx, self, SCRIPT_THROWN, c ?? null) },
        { params: ['String', 'Exception'], impl: (ctx, self, [m, c]) => init(ctx, self, stringIn(m), c ?? null) },
      ],
      raised(ctx, self, error) {
        const s: ExceptionState = { message: error.message, cause: null, line: error.noApexFrame ? -1 : (error.loc?.line ?? null), stack: ctx.callStack(), raised: true, data: error.data, noApexFrame: error.noApexFrame };
        self.native = s;
      },
      instance: {
        getMessage: method([], 'String', (_, self) => {
          const m = state(self).message;
          return m === null ? null : string(m);
        }),
        setMessage: method(['String'], 'void', (_, self, [m]) => void (state(self).message = stringIn(m))),
        getTypeName: method([], 'String', (ctx, self) => string(ctx.qualifiedTypeName((self as { v: ApexObject }).v))),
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
        getStackTraceString: method([], 'String', (ctx, self) => {
          const { stack: frames, noApexFrame } = state(self);
          if (noApexFrame) return string('External entry point');
          return string(frames.map((f) => (f.system ? '(System Code)' : `${f.name}: line ${f.line}, column 1`)).join('\n'));
        }),
        toString: method([], 'String', (ctx, self) => {
          const s = state(self);
          const obj = (self as { v: ApexObject }).v;
          const head = s.raised ? ctx.qualifiedTypeName(obj) : defaultObjectString(obj, (v) => ctx.toString(v));
          return string(`${head}: ${s.message ?? 'null'}`);
        }),
      },
    });
    for (const name of SYSTEM_EXCEPTIONS) r.defineClass(name, { namespace: 'System', superclass: 'Exception' });

    r.defineClass('AuraHandledException', {
      namespace: 'System',
      superclass: 'Exception',
      exactConstructors: true,
      constructors: [
        {
          params: ['String'],
          impl: (ctx, self, [m]) => {
            const aura = ctx.runningLive() === true && runningJobKind(orgRun(ctx)) === null;
            if (!ctx.runningTest() && !aura) throw new ApexException('System.LimitException', 'Can only throw this exception type from VisualForce or Aura context');
            init(ctx, self, SCRIPT_THROWN, null);
            const made = state({ t: 'Ref', v: self });
            made.raised = true;
            made.given = stringIn(m);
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
