// Auth.JWT, Auth.JWS and Auth.JWTBearerTokenExchange (case auth/008): the claims of a token, and the signing and the exchange that need a certificate and an org, which a test cannot have.

import { randomUUID } from 'node:crypto';
import { ApexException, NotImplementedError, definePlugin, integer, nativeState as stateOf, nowMs, string, type NativeContext, type Value } from '@napex/plugin-api';

interface JwtState {
  iss: Value;
  sub: Value;
  aud: Value;
  validity: number;
  claims: Value;
}

const NO_DATA =
  'Data Not Available: The data you were trying to access could not be found. It may be due to another user deleting the data or a system error. If you know the data is not deleted but cannot access it, please look at our support page.';

/** An Apex value as the JSON of a claim: text, numbers and booleans; any other value is not recorded. */
function claimJson(ctx: NativeContext, v: Value): string {
  if (v === null) return 'null';
  if (v.t === 'String') return JSON.stringify(v.v);
  if (v.t === 'Boolean') return String(v.v);
  if (v.t === 'Integer' || v.t === 'Long' || v.t === 'Double' || v.t === 'Decimal') return ctx.toString(v);
  throw new NotImplementedError(`an Auth.JWT additional claim that is a ${v.t}`, ctx.loc);
}

/** The payload: the claims set, then the time of the call, the not-before 30 seconds earlier, the expiry after the validity, and a random id, then the additional claims. */
function payload(ctx: NativeContext, jwt: JwtState): string {
  const now = Math.floor(nowMs() / 1000);
  const parts: [string, string][] = [];
  for (const k of ['iss', 'sub', 'aud'] as const) if (jwt[k] !== null) parts.push([k, claimJson(ctx, jwt[k])]);
  parts.push(['iat', String(now)], ['nbf', String(now - 30)], ['exp', String(now + jwt.validity)], ['jti', JSON.stringify(randomUUID())]);
  if (jwt.claims !== null) {
    const keys = ctx.call(ctx.call(jwt.claims, 'keySet', []), 'iterator', []);
    while ((ctx.call(keys, 'hasNext', []) as { v: boolean }).v) {
      const key = ctx.call(keys, 'next', []);
      parts.push([ctx.toString(key), claimJson(ctx, ctx.call(jwt.claims, 'get', [key]))]);
    }
  }
  return `{${parts.map(([k, v]) => `${JSON.stringify(k)}:${v}`).join(',')}}`;
}

export const authJwtPlugin = definePlugin({
  name: 'stdlib/auth-jwt',
  register(r) {
    r.defineClass('JWT', {
      namespace: 'Auth',
      exactConstructors: true,
      constructors: [{ params: [], impl: (_ctx, self) => void (self.native = { iss: null, sub: null, aud: null, validity: 300, claims: null } satisfies JwtState) }],
      instance: {
        getIss: { params: [], returns: 'String', impl: (_, self) => stateOf<JwtState>(self).iss },
        getSub: { params: [], returns: 'String', impl: (_, self) => stateOf<JwtState>(self).sub },
        getAud: { params: [], returns: 'String', impl: (_, self) => stateOf<JwtState>(self).aud },
        getValidityLength: { params: [], returns: 'Integer', impl: (_, self) => integer(stateOf<JwtState>(self).validity) },
        getAdditionalClaims: { params: [], returns: 'Map<String,Object>', impl: (_, self) => stateOf<JwtState>(self).claims },
        setIss: { params: ['String'], returns: 'void', impl: (_, self, [v]) => void (stateOf<JwtState>(self).iss = v ?? null) },
        setSub: { params: ['String'], returns: 'void', impl: (_, self, [v]) => void (stateOf<JwtState>(self).sub = v ?? null) },
        setAud: { params: ['String'], returns: 'void', impl: (_, self, [v]) => void (stateOf<JwtState>(self).aud = v ?? null) },
        setValidityLength: { params: ['Integer'], returns: 'void', impl: (_, self, [v]) => void (stateOf<JwtState>(self).validity = (v as { v: number }).v) },
        setAdditionalClaims: { params: ['Map<String,Object>'], returns: 'void', impl: (_, self, [v]) => void (stateOf<JwtState>(self).claims = v ?? null) },
        toJSONString: { params: [], returns: 'String', impl: (ctx, self) => string(payload(ctx, stateOf<JwtState>(self))) },
      },
    });
    // A JWS signs with the certificate of the org: a test has none, so the serialization finds no data (the null cases are the platform's own checks).
    r.defineClass('JWS', {
      namespace: 'Auth',
      exactConstructors: true,
      constructors: [{ params: ['Auth.JWT', 'String'], impl: (_ctx, self, [jwt, cert]) => void (self.native = { jwt: jwt ?? null, cert: cert ?? null }) }],
      instance: {
        getCompactSerialization: {
          params: [],
          returns: 'String',
          impl: (_, self) => {
            const { jwt, cert } = stateOf<{ jwt: Value; cert: Value }>(self);
            if (jwt === null) throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
            if (cert === null) throw new ApexException('System.NullPointerException', 'The certificate cannot be null');
            throw new ApexException('System.NoDataFoundException', NO_DATA);
          },
        },
      },
    });
    r.defineClass('JWTBearerTokenExchange', {
      namespace: 'Auth',
      exactConstructors: true,
      constructors: [{ params: ['String', 'Auth.JWS'], impl: (_ctx, self, [endpoint, jws]) => void (self.native = { endpoint: endpoint ?? null, jws: jws ?? null }) }],
      instance: {
        getGrantType: { params: [], returns: 'String', impl: () => string('urn:ietf:params:oauth:grant-type:jwt-bearer') },
        // The exchange signs the token first, which needs the certificate.
        getAccessToken: { params: [], returns: 'String', impl: () => { throw new ApexException('System.NoDataFoundException', NO_DATA); } },
      },
    });
  },
});
