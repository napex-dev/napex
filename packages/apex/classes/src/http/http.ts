// Callouts: HttpRequest, HttpResponse, Http, HttpCalloutMock and Test.setMock; only a mock answers a callout (cases http/*, tests/Tst_Http).
import { identityMethods } from '@napex/apex-values';
import {
  ApexException,
  NotImplementedError,
  blobValue,
  boolean,
  denotedType,
  defineNativeClasses,
  integer,
  javaHashOrder,
  nullArgumentAt,
  string,
  stringOrNull,
  unsupportedInJson,
  nativeState as stateOf,
  type NativeContext,
  type Value,
} from '@napex/apex-model';
import { blobArg, utf8Text } from '../encoding/blob.ts';
import { callOut, callOutWithoutRequest, calloutLimit, calloutsMade, answeringMock, refuseTestWithoutMock, setCalloutMock } from '@napex/org/records';
import { orgRun } from '../apex-host/index.ts';
import { setWebServiceMock } from './web-service-callout.ts';

export interface RequestState {
  endpoint: string | null;
  method: string | null;
  body: string | null;
  compressed: boolean;
  headers: Map<string, string>;
}
interface ResponseState {
  status: string | null;
  statusCode: number;
  body: string | Uint8Array | null;
  headers: Map<string, string>;
}

const req = (self: Value) => stateOf<RequestState>(self);
const res = (self: Value) => stateOf<ResponseState>(self);

export const okResponse = (ctx: NativeContext): NonNullable<Value> =>
  ctx.newObject({ name: 'HttpResponse', args: [] }, { status: 'OK', statusCode: 200, body: '', headers: new Map() } satisfies ResponseState)!;

export const changeResponse = (response: Value, change: Partial<Omit<ResponseState, 'headers'>>): void => void Object.assign(res(response), change);
export const setResponseHeader = (response: Value, name: string, value: string): void => void res(response).headers.set(name, value);

function str(args: Value[], i: number): string {
  const a = args[i];
  if (a === null || a === undefined) throw nullArgumentAt(i + 1);
  if (a.t !== 'String') throw new Error(`expected a String argument, got ${a.t}`);
  return a.v;
}
function knownStr(ctx: NativeContext, args: Value[], what: string): string {
  if (args[0] === null || args[0] === undefined) throw new NotImplementedError(what, ctx.loc);
  return str(args, 0);
}

const bodyText = (body: ResponseState['body']) => (body instanceof Uint8Array ? new TextDecoder('utf-8', { ignoreBOM: true }).decode(body) : body);
const bodyBytes = (body: ResponseState['body']) => (body instanceof Uint8Array ? body : new TextEncoder().encode(body ?? ''));

const copyHeaders = (h: Map<string, string>) => new Map(h);

export const httpClasses = defineNativeClasses({
  name: 'apex-classes/http',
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
        ...identityMethods,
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
        getHeader: { params: ['String'], returns: 'String', impl: (ctx, self, a) => stringOrNull(req(self).headers.get(knownStr(ctx, a, 'HttpRequest.getHeader(null)')) ?? null) },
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
      heapSize: (self) => (self.native as ResponseState).body?.length ?? 0,
      json: unsupportedInJson('Apex Type unsupported in JSON: System.HttpResponse'),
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
        getBody: { params: [], returns: 'String', impl: (_c, self) => stringOrNull(bodyText(res(self).body)) },
        setBodyAsBlob: { params: ['Blob'], returns: 'void', impl: (_c, self, a) => void (res(self).body = utf8Text(blobArg(a[0]))) },
        getBodyAsBlob: { params: [], returns: 'Blob', impl: (_c, self) => blobValue(bodyBytes(res(self).body)) },
        setHeader: {
          params: ['String', 'String'],
          returns: 'void',
          impl: (ctx, self, a) => {
            if (a[0] == null || a[1] == null) throw new NotImplementedError('HttpResponse.setHeader with null', ctx.loc);
            res(self).headers.set(str(a, 0), str(a, 1));
          },
        },
        getHeader: { params: ['String'], returns: 'String', impl: (ctx, self, a) => stringOrNull(res(self).headers.get(knownStr(ctx, a, 'HttpResponse.getHeader(null)')) ?? null) },
        getHeaderKeys: {
          params: [],
          returns: 'List<String>',
          impl: (ctx, self) => {
            return ctx.listOf('String', javaHashOrder([...res(self).headers.keys()]).map(string));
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
            if (t?.name.toLowerCase().replace(/^system\./, '') !== 'httpcalloutmock') throw new NotImplementedError(`Test.setMock for ${t?.name ?? 'null'}`, ctx.loc);
            if (mock && !ctx.instanceOf(mock, 'HttpCalloutMock')) throw new NotImplementedError('Test.setMock with an object that is not an HttpCalloutMock', ctx.loc);
            setCalloutMock(orgRun(ctx), mock ?? null);
          },
        },
      },
    });

    r.defineClass('Limits', {
      namespace: 'System',
      statics: {
        getCallouts: { params: [], returns: 'Integer', impl: (ctx) => integer(calloutsMade(orgRun(ctx))) },
        getLimitCallouts: { params: [], returns: 'Integer', impl: (ctx) => integer(calloutLimit(orgRun(ctx))) },
      },
    });
  },
});

function send(ctx: NativeContext, request: Value): Value {
  const run = orgRun(ctx);
  const test = ctx.runningTest();
  refuseTestWithoutMock(run, test, request !== null, ctx.loc);
  if (request === null) {
    callOutWithoutRequest(run, ctx.loc);
    throw nullArgumentAt(1);
  }
  callOut(run, ctx.loc);
  const mock = answeringMock(run, { test, live: !!ctx.runningLive() }, req(request).endpoint, ctx.loc);
  const response = ctx.call(mock, 'respond', [request]);
  if (response === null || response === undefined) {
    const failure = new ApexException('System.UnexpectedException', 'Cannot invoke "common.apex.api.net.HttpResponse.toString()" because "response" is null');
    throw Object.assign(failure, { uncatchable: true });
  }
  return response;
}
