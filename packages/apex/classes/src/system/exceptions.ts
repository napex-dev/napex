// Exception and the System exception classes; state lives in the `native` slot, shared by user classes that extend Exception.
import { identityMethods, readOnlyMap } from '@napex/apex-values';
import { inaccessibleFields } from '@napex/org/querying';
import { statusCode } from '../database/database-results.ts';
import {
  ApexException,
  NotImplementedError,
  defaultObjectString,
  defineNativeClasses,
  integer,
  string,
  uncatchableException,
  type ApexObject,
  type NativeClassDef,
  type NativeConstructor,
  type NativeContext,
  type NativeInstanceMethod,
  type StackFrame,
  type Value,
  stringIn,
  HEAP_BYTES,
} from '@napex/apex-model';
import { runningJobKind } from '@napex/org/records';
import { orgRun, type QueuedCopy } from '../apex-host/index.ts';
import type { DmlRow } from '@napex/org/saving';

interface ExceptionState extends QueuedCopy {
  message: string | null;
  causeSet?: boolean;
  line: number | null;
  stack: StackFrame[];
  raised: boolean;
  data?: unknown;
  given?: string | null;
  noApexFrame?: boolean;
  inaccessible?: [Value, Value][];
  untraced?: boolean;
  rows?: CopiedRow[];
}

type CopiedRow = Pick<DmlRow, 'index' | 'id'>;
type HeldRow = CopiedRow & Partial<DmlRow>;

export function exceptionDetails(obj: ApexObject): { message: string | null; given: string | null; rows: DmlRow[] } {
  const s = state({ t: 'Ref', v: obj });
  if (s.rows) throw new NotImplementedError('the rows of a DmlException an async job holds, passed on to Aura');
  return { message: s.message, given: s.given ?? null, rows: Array.isArray(s.data) ? (s.data as DmlRow[]) : [] };
}

function namedFields(ctx: NativeContext, s: ExceptionState) {
  if (s.copied) throw new NotImplementedError('getInaccessibleFields() of an exception an async job holds', ctx.loc);
  const fields = inaccessibleFields(s.data) ?? [];
  if (fields === 'unrecorded') throw new NotImplementedError('getInaccessibleFields() of this query refusal', ctx.loc);
  return fields;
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
  'SearchException',
  'SObjectException',
  'RequiredFeatureMissingException',
  'StringException',
  'TypeException',
  'UnexpectedException',
  'XmlException',
];

const REBUILT_BY_A_JOB = ['IllegalArgumentException', 'InvalidHeaderException'];

const KEPT_BY_A_JOB = new Set(
  [...SYSTEM_EXCEPTIONS.filter((name) => !REBUILT_BY_A_JOB.includes(name) && !['FinalException', 'HandledException', 'InvalidParameterValueException', 'NoAccessException', 'NoDataFoundException'].includes(name)), 'QueryException', 'DmlException'].map((name) => `System.${name}`),
);

const REBUILT_PLATFORM = new Set([...REBUILT_BY_A_JOB.map((name) => `System.${name}`), 'eventbus.RetryableException']);

const KEPT_WHEN_RAISED = new Set(
  [
    'AsyncException',
    'DmlException',
    'EmailException',
    'FormulaValidationException',
    'InvalidParameterValueException',
    'JSONException',
    'ListException',
    'MathException',
    'NoSuchElementException',
    'NullPointerException',
    'QueryException',
    'SObjectException',
    'StringException',
    'TypeException',
    'XmlException',
  ].map((name) => `System.${name}`),
);

function copyState(ctx: NativeContext, self: ApexObject, copy: (v: Value) => Value): ExceptionState {
  const s = state({ t: 'Ref', v: self });
  const type = ctx.qualifiedTypeName(self);
  const rebuilt = self.user !== undefined || REBUILT_PLATFORM.has(type);
  if ((!rebuilt && !(s.raised ? KEPT_WHEN_RAISED : KEPT_BY_A_JOB).has(type)) || s.noApexFrame || inaccessibleFields(s.data)) throw new NotImplementedError(`a copy of a ${type} for an async job`, ctx.loc);
  const rows = s.rows ?? (s.raised ? (s.data as DmlRow[] | undefined)?.map(({ index, id }) => ({ index, id })) : undefined);
  return {
    message: s.message,
    cause: copy(s.cause),
    causeSet: s.causeSet,
    line: rebuilt ? -1 : s.line,
    stack: rebuilt ? [] : s.stack,
    raised: !rebuilt && s.raised,
    rows,
    copied: true,
    rebuilt,
  };
}

const RAISED_ONLY = ['DataWeaveScriptException', 'FatalCursorException', 'SerializationException', 'UnsupportedOperationException', 'VisualforceException'];

export function gapConstructors(name: string): NativeConstructor[] {
  return [[], ['String'], ['Exception'], ['String', 'Exception']].map((params) => ({
    params,
    impl: (ctx) => {
      throw new NotImplementedError(`constructing a ${name}`, ctx.loc);
    },
  }));
}

function state(self: Value): ExceptionState {
  const s = (self as { t: 'Ref'; v: ApexObject }).v.native as ExceptionState | undefined;
  if (!s) throw new Error(`exception object without state: ${(self as { v: ApexObject }).v.type.name}`);
  return s;
}

function stackTrace(ctx: NativeContext, self: Value): string {
  const { stack: frames, noApexFrame, untraced, cause, rebuilt } = state(self);
  if (untraced) throw new NotImplementedError('getStackTraceString() of a caught VisualforceException', ctx.loc);
  if (noApexFrame) throw new NotImplementedError('getStackTraceString() of a cause chain without an Apex frame', ctx.loc);
  const own = rebuilt ? 'External entry point' : frames.map((f) => (f.system ? '(System Code)' : `${f.name}: line ${f.line}, column 1`)).join('\n');
  return cause === null ? own : `${own}\nCaused by\n${stackTrace(ctx, cause)}`;
}

function init(ctx: NativeContext, self: ApexObject, message: string | null, cause: Value) {
  const s: ExceptionState = { message, cause, line: ctx.loc.line, stack: ctx.callStack(), raised: false };
  self.native = s;
}

const messageOrDefault = (ctx: NativeContext, self: ApexObject, message: Value): string | null => stringIn(message) ?? (ctx.qualifiedTypeName(self).startsWith('System.') ? SCRIPT_THROWN : null);

const EXCEPTION_CONSTRUCTORS: NativeConstructor[] = [
  { params: [], impl: (ctx, self) => init(ctx, self, SCRIPT_THROWN, null) },
  { params: ['String'], impl: (ctx, self, [m]) => init(ctx, self, messageOrDefault(ctx, self, m ?? null), null) },
  { params: ['Exception'], impl: (ctx, self, [c]) => init(ctx, self, SCRIPT_THROWN, c ?? null) },
  { params: ['String', 'Exception'], impl: (ctx, self, [m, c]) => init(ctx, self, messageOrDefault(ctx, self, m ?? null), c ?? null) },
];

const EVERY_FORM = EXCEPTION_CONSTRUCTORS.map((c) => c.params);

interface Construction {
  has?: readonly (readonly string[])[];
  hidden?: readonly (readonly string[])[];
  takesNullLiteral?: true;
}

export function exceptionConstruction({ has = EVERY_FORM, hidden, takesNullLiteral }: Construction = {}): NativeClassDef {
  const takes = (params: readonly string[]) => has.some((h) => h.join() === params.join());
  return { superclass: 'Exception', exactConstructors: true, constructors: EXCEPTION_CONSTRUCTORS.filter((c) => takes(c.params)), ...(hidden && { hiddenConstructors: hidden }), ...(takesNullLiteral && { takesNullLiteral }) };
}

const LIMITED_CONSTRUCTORS: Record<string, Construction> = {
  NoAccessException: { has: [[]] },
  NoDataFoundException: { has: [[]] },
  NullPointerException: { has: [[]] },
  InvalidParameterValueException: { has: [] },
};

const method = (params: string[], returns: string, impl: NativeInstanceMethod['impl']): NativeInstanceMethod => ({ params, returns, impl });

export const exceptionsClasses = defineNativeClasses({
  name: 'apex-classes/exceptions',
  register(r) {
    r.defineClass('Exception', {
      namespace: 'System',
      extensible: true,
      notConstructible: true,
      constructors: EXCEPTION_CONSTRUCTORS,
      copy: copyState,
      heapSize(self, held) {
        const { message, cause } = self.native as ExceptionState;
        held(cause);
        return HEAP_BYTES.object + (message?.length ?? 0);
      },
      raised(ctx, self, error) {
        const s: ExceptionState = { message: error.nullMessage ? null : error.message, cause: null, line: error.noApexFrame ? -1 : (error.loc?.line ?? null), stack: ctx.callStack(), raised: true, data: error.data, noApexFrame: error.noApexFrame, untraced: error.type === 'System.VisualforceException' };
        self.native = s;
      },
      instance: {
        ...identityMethods,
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
        initCause: method(['Exception'], 'void', (ctx, self, [c]) => {
          const s = state(self);
          if (s.causeSet) throw new ApexException('System.TypeException', 'Cause has already been set');
          if (s.cause !== null) throw new NotImplementedError('initCause() on an exception constructed with a cause', ctx.loc);
          s.cause = c ?? null;
          s.causeSet = s.cause !== null;
          return null;
        }),
        getStackTraceString: method([], 'String', (ctx, self) => {
          const { noApexFrame, cause } = state(self);
          if (noApexFrame && cause === null) return string('External entry point');
          return string(stackTrace(ctx, self));
        }),
        toString: method([], 'String', (ctx, self) => {
          const s = state(self);
          const obj = (self as { v: ApexObject }).v;
          const type = ctx.qualifiedTypeName(obj);
          const named = !REBUILT_PLATFORM.has(type) && (s.raised || (obj.user === undefined && KEPT_BY_A_JOB.has(type)));
          const head = named ? type : defaultObjectString(obj, (v) => ctx.toString(v));
          return string(`${head}: ${s.message ?? 'null'}`);
        }),
      },
    });
    for (const name of SYSTEM_EXCEPTIONS) r.defineClass(name, { namespace: 'System', ...exceptionConstruction(LIMITED_CONSTRUCTORS[name]) });
    for (const name of RAISED_ONLY) r.defineClass(name, { namespace: 'System', superclass: 'Exception', exactConstructors: true, constructors: gapConstructors(`System.${name}`) });

    r.defineClass('QueryException', {
      namespace: 'System',
      ...exceptionConstruction(),
      instance: {
        getInaccessibleFields: method([], 'Map<String,Set<String>>', (ctx, self) => {
          const s = state(self);
          const names = { name: 'Set', args: [{ name: 'String', args: [] }] };
          s.inaccessible ??= namedFields(ctx, s).map(([object, fields]): [Value, Value] => {
            const set = ctx.construct(names, []);
            for (const field of fields) ctx.call(set, 'add', [string(field)]);
            return [string(object), set];
          });
          return readOnlyMap(ctx, { name: 'String', args: [] }, names, s.inaccessible, true);
        }),
      },
    });

    r.defineClass('eventbus.InvalidReplayIdException', { superclass: 'Exception', namespaceRequired: true, exactConstructors: true, constructors: gapConstructors('EventBus.InvalidReplayIdException') });
    r.defineClass('eventbus.RetryableException', { superclass: 'Exception', extensible: true, namespaceRequired: true, exactConstructors: true, constructors: EXCEPTION_CONSTRUCTORS });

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

    const rows = (self: Value): HeldRow[] => state(self).rows ?? (state(self).data as DmlRow[] | undefined) ?? [];
    const refuseConstructed = (self: Value): void => {
      const s = state(self);
      if (!s.raised) throw uncatchableException('System.UnexpectedException', s.message ?? 'null');
    };
    const row = (ctx: NativeContext, self: Value, i: Value | undefined): HeldRow => {
      refuseConstructed(self);
      const n = i?.t === 'Integer' ? i.v : -1;
      const found = rows(self)[n];
      if (!found) throw new NotImplementedError(`DmlException row ${n} of ${rows(self).length}`, ctx.loc);
      return found;
    };
    const rowCount = (self: Value): number => {
      refuseConstructed(self);
      return rows(self).length;
    };
    const optional = (text: string | undefined): Value => (text === undefined ? null : string(text));
    const list = (ctx: NativeContext, xs: string[]) => {
      const l = ctx.construct({ name: 'List', args: [{ name: 'String', args: [] }] }, []);
      for (const x of xs) ctx.call(l, 'add', [string(x)]);
      return l;
    };
    r.defineClass('DmlException', {
      namespace: 'System',
      ...exceptionConstruction(),
      instance: {
        getNumDml: method([], 'Integer', (_, self) => integer(rowCount(self))),
        getDmlIndex: method(['Integer'], 'Integer', (ctx, self, [i]) => integer(row(ctx, self, i).index)),
        getDmlId: method(['Integer'], 'String', (ctx, self, [i]) => {
          const id = row(ctx, self, i).id;
          return id === null ? null : string(id);
        }),
        getDmlMessage: method(['Integer'], 'String', (ctx, self, [i]) => optional(row(ctx, self, i).message)),
        getDmlStatusCode: method(['Integer'], 'String', (ctx, self, [i]) => optional(row(ctx, self, i).code)),
        getDmlType: method(['Integer'], 'StatusCode', (ctx, self, [i]) => {
          const { code } = row(ctx, self, i);
          return code === undefined ? null : statusCode(ctx, code);
        }),
        getDmlFieldNames: method(['Integer'], 'List<String>', (ctx, self, [i]) => {
          const { fields } = row(ctx, self, i);
          return fields === undefined ? null : list(ctx, fields);
        }),
      },
    });
  },
});
