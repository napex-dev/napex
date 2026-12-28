// System.Cookie (cases visualforce/102, 105): immutable, printed without its domain and SameSite.
import { ApexException, NotImplementedError, boolean, defineNativeClasses, integer, string, type ApexObject, type NativeContext, type Value } from '@napex/apex-model';

interface CookieState {
  name: string;
  value: string | null;
  path: string;
  maxAge: number;
  secure: boolean;
  sameSite: string | null;
  httpOnly: boolean;
}

const SAME_SITE = new Set(['', 'None', 'Lax', 'Strict']);

const stateOf = (self: Value): CookieState => (self as { v: ApexObject }).v.native as CookieState;

export const cookieName = (cookie: Value): string => stateOf(cookie).name;

const text = (v: Value | undefined): string | null => (v?.t === 'String' ? v.v : null);
const optional = (v: string | null): Value => (v === null ? null : string(v));

function construct(_ctx: NativeContext, self: ApexObject, [name, value, path, maxAge, secure, sameSite, httpOnly]: Value[]): void {
  if (name?.t !== 'String') throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
  const site = text(sameSite);
  if (site !== null && !SAME_SITE.has(site)) throw new ApexException('System.InvalidParameterValueException', `Invalid SameSite value "${site}". Expected one of: None, Lax, or Secure.`);
  self.native = {
    name: name.v,
    value: text(value),
    path: text(path) || '/',
    maxAge: maxAge?.t === 'Integer' ? maxAge.v : -1,
    secure: secure?.t === 'Boolean' && secure.v,
    sameSite: site,
    httpOnly: httpOnly?.t === 'Boolean' && httpOnly.v,
  } satisfies CookieState;
}

const BASE = ['String', 'String', 'String', 'Integer', 'Boolean'];

export const cookieClasses = defineNativeClasses({
  name: 'apex-classes/cookie',
  register(r) {
    r.defineClass('Cookie', {
      namespace: 'System',
      constructors: [BASE, [...BASE, 'String'], [...BASE, 'String', 'Boolean']].map((params) => ({ params, impl: construct })),
      instance: {
        getName: { params: [], returns: 'String', impl: (_, self) => string(stateOf(self).name) },
        getValue: { params: [], returns: 'String', impl: (_, self) => optional(stateOf(self).value) },
        getPath: { params: [], returns: 'String', impl: (_, self) => string(stateOf(self).path) },
        getMaxAge: { params: [], returns: 'Integer', impl: (_, self) => integer(stateOf(self).maxAge) },
        isSecure: { params: [], returns: 'Boolean', impl: (_, self) => boolean(stateOf(self).secure) },
        isHttpOnly: { params: [], returns: 'Boolean', impl: (_, self) => boolean(stateOf(self).httpOnly) },
        getSameSite: { params: [], returns: 'String', impl: (_, self) => optional(stateOf(self).sameSite) },
        getDomain: { params: [], returns: 'String', impl: (ctx) => {
          const host = ctx.orgDomain();
          if (!host) throw new NotImplementedError('Cookie.getDomain(): the schema holds no org domain', ctx.loc, 'project-data');
          return string(host);
        } },
        toString: { params: [], returns: 'String', impl: (_: unknown, self: Value) => {
          const c = stateOf(self);
          return string(`System.Cookie[${c.name}=${c.value};path=${c.path};expires=${c.maxAge};isSecure=${c.secure};isHttpOnly=${c.httpOnly}]`);
        } },
      },
    });
  },
});
