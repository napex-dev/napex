// REST: RestContext, RestRequest and RestResponse, the state a test sets up for a @RestResource method (cases rest/*, tests/Tst_Rest).

import { ApexException, definePlugin, integer, string, type ApexObject, type NativeContext, type Value } from '@napex/plugin-api';

/** What RestContext holds: the request and response a test assigned; null until it does (case rest/003). */
interface ContextState {
  request: Value;
  response: Value;
}
const KEY = {};
const contextState = (ctx: NativeContext): ContextState => ctx.runState<ContextState>(KEY, () => ({ request: null, response: null }));

const stringMap = (ctx: NativeContext): Value => ctx.construct({ name: 'Map', args: [{ name: 'String', args: [] }, { name: 'String', args: [] }] }, []);

/** Puts one entry in a map field of the object (cases rest/001, 002); the field is never null, because Apex code cannot assign it. */
function putEntry(ctx: NativeContext, self: Value, field: string, args: Value[], check: boolean): void {
  const name = args[0] ?? null;
  if (check && (name === null || name.t !== 'String')) {
    throw new ApexException('System.InvalidHeaderException', 'Header name "null" is not allowed.');
  }
  const map = (self as { v: ApexObject }).v.fields.get(field) ?? null;
  ctx.call(map, 'put', [name, args[1] ?? null]);
}

/** The hash of an object compared by reference: stable for the object's life. The org's values are not recorded; the case compares two calls (rest/007). */
const identityHashes = new WeakMap<ApexObject, number>();
let hashesIssued = 0;
function identityHash(self: Value): Value {
  const obj = (self as { v: ApexObject }).v;
  if (!identityHashes.has(obj)) identityHashes.set(obj, ++hashesIssued * 7919 + 1);
  return integer(identityHashes.get(obj)!);
}

/** `RestRequest:[headers={}, httpMethod=null, ...]`, fields in the org's order (case rest/007). */
function describe(self: Value, ctx: NativeContext, names: string[]): Value {
  const fields = (self as { v: ApexObject }).v.fields;
  const typeName = (self as { v: ApexObject }).v.type.name;
  const parts = names.map((n) => {
    const v = fields.get(n) ?? null;
    return `${n}=${v === null ? 'null' : ctx.toString(v)}`;
  });
  return string(`${typeName}:[${parts.join(', ')}]`);
}

export const restPlugin = definePlugin({
  name: 'stdlib/rest',
  register(r) {
    r.defineClass('RestRequest', {
      namespace: 'System',
      fields: {
        headers: 'Map<String, String>',
        httpMethod: 'String',
        params: 'Map<String, String>',
        remoteAddress: 'String',
        requestBody: 'Blob',
        requestURI: 'String',
        resourcePath: 'String',
      },
      readOnlyFields: ['headers', 'params'],
      constructors: [
        {
          params: [],
          impl: (ctx, self) => {
            self.fields.set('headers', stringMap(ctx));
            self.fields.set('params', stringMap(ctx));
          },
        },
      ],
      instance: {
        addHeader: { params: ['String', 'String'], returns: 'void', impl: (ctx, self, a) => putEntry(ctx, self, 'headers', a, true) },
        addParameter: { params: ['String', 'String'], returns: 'void', impl: (ctx, self, a) => putEntry(ctx, self, 'params', a, false) },
        hashCode: { params: [], returns: 'Integer', impl: (_ctx: NativeContext, self: Value) => identityHash(self) },
        toString: {
          params: [],
          returns: 'String',
          impl: (ctx: NativeContext, self: Value) => describe(self, ctx, ['headers', 'httpMethod', 'params', 'remoteAddress', 'requestBody', 'requestURI', 'resourcePath']),
        },
      },
    });

    r.defineClass('RestResponse', {
      namespace: 'System',
      fields: {
        headers: 'Map<String, String>',
        responseBody: 'Blob',
        statusCode: 'Integer',
      },
      readOnlyFields: ['headers'],
      constructors: [{ params: [], impl: (ctx: NativeContext, self: ApexObject) => void self.fields.set("headers", stringMap(ctx)) }],
      instance: {
        addHeader: { params: ['String', 'String'], returns: 'void', impl: (ctx, self, a) => putEntry(ctx, self, 'headers', a, true) },
        hashCode: { params: [], returns: 'Integer', impl: (_ctx: NativeContext, self: Value) => identityHash(self) },
        toString: { params: [], returns: 'String', impl: (ctx: NativeContext, self: Value) => describe(self, ctx, ['headers', 'responseBody', 'statusCode']) },
      },
    });

    r.defineClass('RestContext', {
      namespace: 'System',
      properties: {
        request: { type: 'RestRequest', get: (ctx) => contextState(ctx).request, set: (ctx, v) => void (contextState(ctx).request = v) },
        response: { type: 'RestResponse', get: (ctx) => contextState(ctx).response, set: (ctx, v) => void (contextState(ctx).response = v) },
      },
    });
  },
});
