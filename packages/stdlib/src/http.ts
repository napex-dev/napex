// Callouts: HttpRequest, HttpResponse, Http, the HttpCalloutMock interface and Test.setMock (cases http/*, tests/Tst_Http).
// A callout runs only against a mock, in a test; a real endpoint is a gap.

import {
  ApexException,
  NotImplementedError,
  blobValue,
  boolean,
  denotedType,
  definePlugin,
  integer,
  javaHashOrder,
  nullArgumentAt,
  string,
  stringOrNull,
  nativeState as stateOf,
  type NativeContext,
  type Value,
} from '@napex/plugin-api';
import { blobArg, utf8Text } from './blob.ts';
import { calloutState, refusedCallout } from './callouts.ts';
import { setWebServiceMock } from './web-service-callout.ts';

interface RequestState {
  endpoint: string | null;
  method: string | null;
  body: string | null;
  compressed: boolean;
  headers: Map<string, string>;
}
interface ResponseState {
  status: string | null;
  statusCode: number;
  body: string | null;
  headers: Map<string, string>;
}

const req = (self: Value) => stateOf<RequestState>(self);
const res = (self: Value) => stateOf<ResponseState>(self);

/** The String argument at a position, or the NullPointerException the org raises for null (cases http/001, 002). */
function str(args: Value[], i: number): string {
  const a = args[i];
  if (a === null || a === undefined) throw nullArgumentAt(i + 1);
  if (a.t !== 'String') throw new Error(`expected a String argument, got ${a.t}`);
  return a.v;
}
/** A String argument where the org's reaction to null was not recorded. */
function knownStr(ctx: NativeContext, args: Value[], what: string): string {
  if (args[0] === null || args[0] === undefined) throw new NotImplementedError(what, ctx.loc);
  return str(args, 0);
}

const copyHeaders = (h: Map<string, string>) => new Map(h);

export const httpPlugin = definePlugin({
  name: 'stdlib/http',
  register(r) {
    r.defineClass('HttpCalloutMock', { namespace: 'System' });

    r.defineClass('HttpRequest', {
      namespace: 'System',
      constructors: [
        {
          params: [],
          impl: (_ctx, self) => {
            self.native = { endpoint: null, method: null, body: '', compressed: false, headers: new Map() } satisfies RequestState;
          },
        },
      ],
      copy: (_ctx, self) => {
        const s = self.native as RequestState;
        return { ...s, headers: copyHeaders(s.headers) };
      },
      instance: {
        setEndpoint: { params: ['String'], returns: 'void', impl: (_c, self, a) => void (req(self).endpoint = str(a, 0)) },
        getEndpoint: { params: [], returns: 'String', impl: (_c, self) => stringOrNull(req(self).endpoint) },
        setMethod: { params: ['String'], returns: 'void', impl: (_c, self, a) => void (req(self).method = str(a, 0)) },
        getMethod: { params: [], returns: 'String', impl: (_c, self) => stringOrNull(req(self).method) },
        setBody: { params: ['String'], returns: 'void', impl: (_c, self, a) => void (req(self).body = str(a, 0)) },
        getBody: { params: [], returns: 'String', impl: (_c, self) => stringOrNull(req(self).body) },
        setBodyAsBlob: { params: ['Blob'], returns: 'void', impl: (_c, self, a) => void (req(self).body = utf8Text(blobArg(a[0]))) },
        getBodyAsBlob: { params: [], returns: 'Blob', impl: (_c, self) => blobValue(new TextEncoder().encode(req(self).body ?? '')) },
        setHeader: {
          params: ['String', 'String'],
          returns: 'void',
          impl: (_c, self, a) => {
            const k = str(a, 0);
            req(self).headers.set(k, str(a, 1));
          },
        },
        // Header names are case-sensitive; an unset one is null (case http/001).
        getHeader: { params: ['String'], returns: 'String', impl: (ctx, self, a) => stringOrNull(req(self).headers.get(knownStr(ctx, a, 'HttpRequest.getHeader(null)')) ?? null) },
        // The flag defaults to false; null is the org's NullPointerException (case http/004).
        setCompressed: {
          params: ['Boolean'],
          returns: 'void',
          impl: (_c, self, a) => {
            if (a[0] === null || a[0] === undefined) throw nullArgumentAt(1);
            req(self).compressed = (a[0] as { v: boolean }).v;
          },
        },
        getCompressed: { params: [], returns: 'Boolean', impl: (_c, self) => boolean(req(self).compressed) },
        setTimeout: {
          params: ['Integer'],
          returns: 'void',
          impl: (ctx, _self, a) => {
            if (a[0]?.t !== 'Integer') throw new NotImplementedError('HttpRequest.setTimeout(null)', ctx.loc);
          },
        },
        toString: {
          params: [],
          returns: 'String',
          impl: (_c: NativeContext, self: Value) => string(`System.HttpRequest[Endpoint=${req(self).endpoint}, Method=${req(self).method}]`),
        },
      },
    });

    r.defineClass('HttpResponse', {
      namespace: 'System',
      constructors: [
        {
          params: [],
          impl: (_ctx, self) => {
            self.native = { status: null, statusCode: 0, body: '', headers: new Map() } satisfies ResponseState;
          },
        },
      ],
      copy: (_ctx, self) => {
        const s = self.native as ResponseState;
        return { ...s, headers: copyHeaders(s.headers) };
      },
      instance: {
        setStatusCode: {
          params: ['Integer'],
          returns: 'void',
          impl: (_c, self, a) => {
            if (a[0] === null || a[0] === undefined) throw nullArgumentAt(1);
            res(self).statusCode = (a[0] as { v: number }).v;
          },
        },
        getStatusCode: { params: [], returns: 'Integer', impl: (_c, self) => integer(res(self).statusCode) },
        setStatus: {
          params: ['String'],
          returns: 'void',
          impl: (ctx, self, a) => {
            if (a[0] === null || a[0] === undefined) throw new NotImplementedError('HttpResponse.setStatus(null)', ctx.loc);
            res(self).status = str(a, 0);
          },
        },
        getStatus: { params: [], returns: 'String', impl: (_c, self) => stringOrNull(res(self).status) },
        setBody: { params: ['String'], returns: 'void', impl: (_c, self, a) => void (res(self).body = str(a, 0)) },
        getBody: { params: [], returns: 'String', impl: (_c, self) => stringOrNull(res(self).body) },
        setBodyAsBlob: { params: ['Blob'], returns: 'void', impl: (_c, self, a) => void (res(self).body = utf8Text(blobArg(a[0]))) },
        getBodyAsBlob: { params: [], returns: 'Blob', impl: (_c, self) => blobValue(new TextEncoder().encode(res(self).body ?? '')) },
        setHeader: {
          params: ['String', 'String'],
          returns: 'void',
          impl: (ctx, self, a) => {
            if (a[0] == null || a[1] == null) throw new NotImplementedError('HttpResponse.setHeader with null', ctx.loc);
            res(self).headers.set(str(a, 0), str(a, 1));
          },
        },
        getHeader: { params: ['String'], returns: 'String', impl: (ctx, self, a) => stringOrNull(res(self).headers.get(knownStr(ctx, a, 'HttpResponse.getHeader(null)')) ?? null) },
        // The keys come in a Java HashMap's order, not the order they were set in (case http/005).
        getHeaderKeys: {
          params: [],
          returns: 'List<String>',
          impl: (ctx, self) => {
            const list = ctx.construct({ name: 'List', args: [{ name: 'String', args: [] }] }, []);
            for (const k of javaHashOrder([...res(self).headers.keys()])) ctx.call(list, 'add', [string(k)]);
            return list;
          },
        },
        toString: {
          params: [],
          returns: 'String',
          impl: (_c: NativeContext, self: Value) => string(`System.HttpResponse[Status=${res(self).status}, StatusCode=${res(self).statusCode}]`),
        },
      },
    });

    r.defineClass('Http', {
      namespace: 'System',
      constructors: [{ params: [], impl: () => undefined }],
      instance: {
        send: { params: ['HttpRequest'], returns: 'HttpResponse', impl: (ctx, _self, [request]) => send(ctx, request ?? null) },
      },
    });

    r.defineClass('Test', {
      namespace: 'System',
      statics: {
        setMock: {
          params: ['Type', 'Object'],
          returns: 'void',
          impl: (ctx, [type, mock]) => {
            const t = type?.t === 'Ref' ? denotedType(type.v) : undefined;
            if (t?.name.toLowerCase().replace(/^system\./, '') === 'webservicemock') return setWebServiceMock(ctx, mock ?? null);
            // `System.HttpCalloutMock.class` next to a source class of the same name arrives qualified.
            if (t?.name.toLowerCase().replace(/^system\./, '') !== 'httpcalloutmock') throw new NotImplementedError(`Test.setMock for ${t?.name ?? 'null'}`, ctx.loc);
            if (mock && !ctx.instanceOf(mock, 'HttpCalloutMock')) throw new NotImplementedError('Test.setMock with an object that is not an HttpCalloutMock', ctx.loc);
            // Test.setMock(HttpCalloutMock.class, null) is silent in the org; what a callout then does is not recorded.
            calloutState(ctx).mock = mock ?? null;
          },
        },
      },
    });

    r.defineClass('Limits', {
      namespace: 'System',
      statics: {
        getCallouts: { params: [], returns: 'Integer', impl: (ctx) => integer(calloutState(ctx).counts.at(-1)!) },
        getLimitCallouts: { params: [], returns: 'Integer', impl: () => integer(100) },
      },
    });
  },
});

const UNCOMMITTED = 'You have uncommitted work pending. Please commit or rollback before calling out';

/** Http.send, in the order the org checks (cases http/003, tests/Tst_Http). */
function send(ctx: NativeContext, request: Value): Value {
  const s = calloutState(ctx);
  const blocked = s.pendingDml || s.savepoint;
  if (ctx.runningTest() && s.mock === undefined) {
    // A TypeException the org does not prefix in a test result; no callout is counted.
    if (request === null) throw new NotImplementedError('Http.send(null) in a test without a mock', ctx.loc);
    throw new ApexException('System.TypeException', 'Methods defined as TestMethod do not support Web service callouts');
  }
  if (request === null) {
    if (blocked) throw new NotImplementedError('Http.send(null) after DML', ctx.loc);
    if (s.counts[s.counts.length - 1]! >= 100) throw new NotImplementedError('more than 100 callouts in a transaction', ctx.loc);
    s.counts[s.counts.length - 1]!++;
    throw nullArgumentAt(1);
  }
  if (s.refusal) {
    if (blocked) throw new NotImplementedError('a callout after DML or a savepoint in a job that may not call out', ctx.loc);
    throw refusedCallout(s.refusal);
  }
  // Pending DML outranks an active savepoint (case tests/Tst_HttpDml). Neither is counted as a callout.
  if (s.pendingDml) throw new ApexException('System.CalloutException', UNCOMMITTED);
  if (s.savepoint) throw new ApexException('System.CalloutException', 'All active Savepoints must be released before making callouts.');
  if (s.counts[s.counts.length - 1]! >= 100) throw new NotImplementedError('more than 100 callouts in a transaction', ctx.loc);
  s.counts[s.counts.length - 1]!++;
  if (!ctx.runningTest()) {
    if (req(request).endpoint === null) throw new ApexException('System.CalloutException', 'Endpoint can not be null');
    s.mock ??= s.liveMock?.();
    if (s.mock === undefined) {
      throw new NotImplementedError(ctx.runningLive?.() ? 'a callout: a component preview never sends one, so name an HttpCalloutMock class of the project to answer it (--callout-mock <Class>), or mock the Apex method that makes it' : 'a callout outside a test', ctx.loc);
    }
  }
  if (s.mock === null) throw new NotImplementedError('a callout after Test.setMock(HttpCalloutMock.class, null)', ctx.loc);
  const response = ctx.call(s.mock!, 'respond', [request]);
  if (response === null || response === undefined) {
    // The org's own NullPointerException inside the platform; no Apex catch reaches it there (case tests/Tst_Http, caught here).
    throw new ApexException('System.UnexpectedException', 'Cannot invoke "common.apex.api.net.HttpResponse.toString()" because "response" is null');
  }
  return response;
}
