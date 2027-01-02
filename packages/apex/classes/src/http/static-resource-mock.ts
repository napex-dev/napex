// StaticResourceCalloutMock and MultiStaticResourceCalloutMock: a mock that answers each callout with one response object, its body a static resource (cases tests/Tst_StaticResourceMock, http/012).
import { identityMethods } from '@napex/apex-values';
import {
  ApexException,
  NotImplementedError,
  defineNativeClasses,
  nativeState as stateOf,
  nullArgumentAt,
  string,
  type NativeClassDef,
  type NativeContext,
  type Value,
} from '@napex/apex-model';
import { staticResourceNamed } from '@napex/org/records';
import { orgRun } from '../apex-host/index.ts';
import type { RequestState, ResponseState } from './http.ts';

interface MockState {
  readonly response: NonNullable<Value>;
}
interface SingleState extends MockState {
  resource: string | null;
}
interface MultiState extends MockState {
  readonly resources: Map<string | null, string | null>;
}

const single = (self: Value) => stateOf<SingleState>(self);
const multi = (self: Value) => stateOf<MultiState>(self);
const responseOf = (self: Value) => stateOf<ResponseState>(stateOf<MockState>(self).response);

const textOf = (value: Value | undefined): string | null => (value?.t === 'String' ? value.v : null);

function given<T extends NonNullable<Value>['t']>(args: Value[], i: number, type: T): Extract<Value, { t: T }> {
  const value = args[i] ?? null;
  if (value === null) throw nullArgumentAt(i + 1);
  if (value.t !== type) throw new Error(`expected a ${type} argument, got ${value.t}`);
  return value as Extract<Value, { t: T }>;
}

const newResponse = (ctx: NativeContext): NonNullable<Value> =>
  ctx.newObject({ name: 'HttpResponse', args: [] }, { status: 'OK', statusCode: 200, body: '', headers: new Map() } satisfies ResponseState)!;

function atSystemLine<T>(systemLine: number, run: () => T): T {
  try {
    return run();
  } catch (err) {
    throw err instanceof ApexException ? Object.assign(err, { systemCode: true, systemLine }) : err;
  }
}

function answer(ctx: NativeContext, self: Value, resource: string | null, systemLine: number): Value {
  responseOf(self).body = atSystemLine(systemLine, () => staticResourceNamed(orgRun(ctx), resource, 'a callout mock', ctx.loc)).body();
  return stateOf<MockState>(self).response;
}

function endpointOf(request: Value | undefined): string | null {
  if (!request) throw new ApexException('System.NullPointerException', 'Attempt to de-reference a null object');
  return stateOf<RequestState>(request).endpoint;
}

const answerSettings: NativeClassDef['instance'] = {
  setStatusCode: { params: ['Integer'], returns: 'void', impl: (_c, self, a) => void (responseOf(self).statusCode = given(a, 0, 'Integer').v) },
  setStatus: { params: ['String'], returns: 'void', impl: (_c, self, a) => void (responseOf(self).status = given(a, 0, 'String').v) },
  setHeader: { params: ['String', 'String'], returns: 'void', impl: (_c, self, a) => void responseOf(self).headers.set(given(a, 0, 'String').v, given(a, 1, 'String').v) },
};

export const staticResourceMockClasses = defineNativeClasses({
  name: 'apex-classes/static-resource-mock',
  register(r) {
    r.defineClass('StaticResourceCalloutMock', {
      namespace: 'System',
      interfaces: ['HttpCalloutMock'],
      constructors: [{ params: [], impl: (ctx, self) => void (self.native = { response: newResponse(ctx), resource: null } satisfies SingleState) }],
      heapSize: (self, held) => {
        const { response, resource } = self.native as SingleState;
        held(response);
        return resource?.length ?? 0;
      },
      instance: {
        ...identityMethods,
        ...answerSettings,
        setStaticResource: { params: ['String'], returns: 'void', impl: (_c, self, [name]) => void (single(self).resource = textOf(name)) },
        respond: { params: ['HttpRequest'], returns: 'HttpResponse', impl: (ctx, self) => answer(ctx, self, single(self).resource, 28) },
        toString: {
          params: [],
          returns: 'String',
          impl: (ctx: NativeContext, self: Value) => string(`StaticResourceCalloutMock:[res=${ctx.toString(single(self).response)}, staticResourceName=${single(self).resource}]`),
        },
      },
    });

    r.defineClass('MultiStaticResourceCalloutMock', {
      namespace: 'System',
      interfaces: ['HttpCalloutMock'],
      constructors: [{ params: [], impl: (ctx, self) => void (self.native = { response: newResponse(ctx), resources: new Map() } satisfies MultiState) }],
      heapSize: (self, held) => {
        const { response, resources } = self.native as MultiState;
        held(response);
        return [...resources].flat().reduce((size, text) => size + (text?.length ?? 0), 0);
      },
      instance: {
        ...identityMethods,
        ...answerSettings,
        setStaticResource: { params: ['String', 'String'], returns: 'void', impl: (_c, self, [endpoint, name]) => void multi(self).resources.set(textOf(endpoint), textOf(name)) },
        respond: {
          params: ['HttpRequest'],
          returns: 'HttpResponse',
          impl: (ctx, self, [request]) => {
            const endpoint = atSystemLine(29, () => endpointOf(request));
            return answer(ctx, self, multi(self).resources.get(endpoint) ?? null, 30);
          },
        },
        toString: {
          params: [],
          returns: 'String',
          impl: (ctx: NativeContext, self: Value) => {
            if (multi(self).resources.size) throw new NotImplementedError('printing a MultiStaticResourceCalloutMock that has static resources', ctx.loc);
            return string(`MultiStaticResourceCalloutMock:[m={}, res=${ctx.toString(multi(self).response)}]`);
          },
        },
      },
    });
  },
});
