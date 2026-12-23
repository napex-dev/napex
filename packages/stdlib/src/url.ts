// System.Url (cases url/*): the parts of a URL as java.net.URL reports them, relative resolution as java.net.URI does, and the org's own URL from the mirror.
// A form the recordings do not show is a gap.

import { ApexException, NotImplementedError, definePlugin, integer, string, stringOrNull, type ApexObject, type NativeContext, type Value } from '@napex/plugin-api';
import { identityMethods } from './identity.ts';

export interface UrlState {
  protocol: string;
  /** The authority as written, or null when the URL has none (`mailto:`). */
  authority: string | null;
  userInfo: string | null;
  host: string;
  /** The port as written: -1 when absent, null when it is not a number (`a.com:abc`). */
  port: number | null;
  path: string;
  query: string | null;
  ref: string | null;
}

const state = (v: Value): UrlState => (v as { v: ApexObject }).v.native as UrlState;
const stringError = (message: string) => new ApexException('System.StringException', message);

/** java.net.URI's characters that may not appear in a path. */
const ILLEGAL_IN_PATH = /[\u0000-\u0020"<>\\^`{|}\u007f]/;

/** Splits `host:port` of an authority after its user info. */
function hostAndPort(authority: string): { userInfo: string | null; host: string; port: number | null } {
  const at = authority.lastIndexOf('@');
  const userInfo = at >= 0 ? authority.slice(0, at) : null;
  const rest = at >= 0 ? authority.slice(at + 1) : authority;
  const colon = rest.indexOf(':');
  if (colon < 0) return { userInfo, host: rest, port: -1 };
  const text = rest.slice(colon + 1);
  return { userInfo, host: rest.slice(0, colon), port: text === '' ? -1 : /^\d+$/.test(text) ? Number(text) : null };
}

/** `new Url(spec)`: the errors are java.net.URL's `no protocol` and java.net.URI's index messages (case url/002). */
export function parseUrl(spec: string): UrlState {
  const scheme = /^([A-Za-z][A-Za-z0-9+.-]*):/.exec(spec);
  if (!scheme) throw stringError(spec.startsWith(':') ? `Expected scheme name at index 0: ${spec}` : `no protocol: ${spec}`);
  const protocol = scheme[1]!;
  let rest = spec.slice(scheme[0].length);
  let ref: string | null = null;
  let query: string | null = null;
  const hash = rest.indexOf('#');
  if (hash >= 0) {
    ref = rest.slice(hash + 1);
    rest = rest.slice(0, hash);
  }
  const question = rest.indexOf('?');
  if (question >= 0) {
    query = rest.slice(question + 1);
    rest = rest.slice(0, question);
  }
  let authority: string | null = null;
  let path = rest;
  if (rest.startsWith('//')) {
    const slash = rest.indexOf('/', 2);
    authority = slash < 0 ? rest.slice(2) : rest.slice(2, slash);
    path = slash < 0 ? '' : rest.slice(slash);
    if (authority === '' && path === '' && query === null && ref === null) throw stringError(`Expected authority at index ${spec.length}: ${spec}`);
  }
  const bad = ILLEGAL_IN_PATH.exec(path);
  if (bad) {
    const at = spec.indexOf(path) + bad.index;
    throw stringError(`Illegal character in path at index ${at}: ${spec}`);
  }
  if ((query !== null && ILLEGAL_IN_PATH.test(query)) || (ref !== null && ILLEGAL_IN_PATH.test(ref)) || (authority !== null && ILLEGAL_IN_PATH.test(authority))) {
    throw new NotImplementedError(`new Url(String) with an illegal character outside the path`);
  }
  const parts = authority === null ? { userInfo: null, host: '', port: -1 as number | null } : hostAndPort(authority);
  return { protocol, authority, ...parts, path, query, ref };
}

/** `new Url(protocol, host, port, file)`: only the protocols java.net.URL has handlers for (case url/002). */
function buildUrl(protocol: string, host: string | null, port: number, file: string): UrlState {
  if (!['http', 'https', 'ftp', 'file', 'jar', 'mailto'].includes(protocol.toLowerCase())) throw stringError(`unknown protocol: ${protocol}`);
  let ref: string | null = null;
  const hash = file.indexOf('#');
  if (hash >= 0) {
    ref = file.slice(hash + 1);
    file = file.slice(0, hash);
  }
  let query: string | null = null;
  const question = file.indexOf('?');
  if (question >= 0) {
    query = file.slice(question + 1);
    file = file.slice(0, question);
  }
  const authority = host === null || host === '' ? null : port === -1 ? host : `${host}:${port}`;
  return { protocol, authority, userInfo: null, host: host ?? '', port: host === null || host === '' ? -1 : port, path: file, query, ref };
}

/** Removes `.` and `..` segments, as java.net.URI.normalize does. */
function normalize(path: string): string {
  const out: string[] = [];
  const segments = path.split('/');
  segments.forEach((seg, i) => {
    const last = i === segments.length - 1;
    if (seg === '.') {
      if (last) out.push('');
    } else if (seg === '..') {
      if (out.length > 1 && out[out.length - 1] !== '..') out.pop();
      else if (!(out.length === 1 && out[0] === '')) out.push('..');
      if (last) out.push('');
    } else out.push(seg);
  });
  return out.join('/');
}

/** `new Url(context, spec)`: java.net.URI.resolve (case url/003). */
function resolveUrl(base: UrlState, spec: string): UrlState {
  const child = parseRelative(spec);
  if (child.protocol !== null) return parseUrl(spec);
  if (child.authority === null && child.path === '' && child.ref !== null && child.query === null) return { ...base, ref: child.ref };
  if (child.authority !== null) return { ...base, ...hostAndPartsOf(child.authority), authority: child.authority, path: child.path, query: child.query, ref: child.ref };
  const absolute = child.path.startsWith('/');
  const path = absolute ? child.path : normalize(base.path.slice(0, base.path.lastIndexOf('/') + 1) + child.path);
  return { ...base, path, query: child.query, ref: child.ref };
}

const hostAndPartsOf = (authority: string) => hostAndPort(authority);

/** A reference that may lack a scheme: the parts of `spec`, with protocol null when it has none. */
function parseRelative(spec: string): { protocol: string | null; authority: string | null; path: string; query: string | null; ref: string | null } {
  if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(spec)) return { protocol: 'x', authority: null, path: '', query: null, ref: null };
  let rest = spec;
  let ref: string | null = null;
  let query: string | null = null;
  const hash = rest.indexOf('#');
  if (hash >= 0) {
    ref = rest.slice(hash + 1);
    rest = rest.slice(0, hash);
  }
  const question = rest.indexOf('?');
  if (question >= 0) {
    query = rest.slice(question + 1);
    rest = rest.slice(0, question);
  }
  let authority: string | null = null;
  let path = rest;
  if (rest.startsWith('//')) {
    const slash = rest.indexOf('/', 2);
    authority = slash < 0 ? rest.slice(2) : rest.slice(2, slash);
    path = slash < 0 ? '' : rest.slice(slash);
  }
  return { protocol: null, authority, path, query, ref };
}

const external = (u: UrlState): string =>
  `${u.protocol}:${u.authority === null ? '' : `//${u.authority}`}${u.path}${u.query === null ? '' : `?${u.query}`}${u.ref === null ? '' : `#${u.ref}`}`;

const known = (u: UrlState, what: string): number => {
  if (u.port === null) throw new NotImplementedError(`Url.${what} of a URL whose port is not a number`);
  return u.port;
};

const DEFAULT_PORTS: Record<string, number> = { http: 80, https: 443, ftp: 21 };

const urlValue = (ctx: NativeContext, u: UrlState): Value => ctx.newObject({ name: 'Url', args: [] }, u);

/** The org's My Domain URL from the mirror (case url/005). */
export function orgDomainUrl(ctx: NativeContext): Value {
  const host = ctx.orgDomain();
  if (!host) throw new NotImplementedError('Url.getOrgDomainUrl(): the schema holds no org domain');
  return urlValue(ctx, parseUrl(`https://${host}`));
}

const isNull = (v: Value | undefined): v is null | undefined => v === null || v === undefined;
const text = (v: Value | undefined): string => (v as { v: string }).v;
const NPE_DEREF = () => new ApexException('System.NullPointerException', 'Attempt to de-reference a null object');

export const urlPlugin = definePlugin({
  name: 'stdlib/url',
  register(r) {
    r.defineClass('Url', {
      namespace: 'System',
      removedStatics: { getSalesforceBaseUrl: 58 },
      constructors: [
        {
          params: ['String'],
          impl: (_ctx, self, a) => {
            if (isNull(a[0])) throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
            self.native = parseUrl(text(a[0]));
          },
        },
        {
          params: ['Url', 'String'],
          impl: (_ctx, self, a) => {
            if (isNull(a[0])) throw NPE_DEREF();
            if (isNull(a[1])) throw new NotImplementedError('new Url(Url, null): the org fails with an internal error');
            self.native = resolveUrl(state(a[0]), text(a[1]));
          },
        },
        {
          params: ['String', 'String', 'String'],
          impl: (_ctx, self, a) => {
            if (isNull(a[0]) || isNull(a[2])) throw new NotImplementedError('new Url(protocol, host, file) with a null protocol or file');
            self.native = buildUrl(text(a[0]), isNull(a[1]) ? null : text(a[1]), -1, text(a[2]));
          },
        },
        {
          params: ['String', 'String', 'Integer', 'String'],
          impl: (_ctx, self, a) => {
            if (isNull(a[0]) || isNull(a[2]) || isNull(a[3])) {
              if (!isNull(a[0]) && isNull(a[2])) throw NPE_DEREF();
              throw new NotImplementedError('new Url(protocol, host, port, file) with a null argument');
            }
            self.native = buildUrl(text(a[0]), isNull(a[1]) ? null : text(a[1]), (a[2] as { v: number }).v, text(a[3]));
          },
        },
      ],
      statics: {
        getOrgDomainUrl: { params: [], returns: 'Url', impl: (ctx) => orgDomainUrl(ctx) },
        // Removed after 58 (a class at a later apiVersion does not compile it); below that it answers the org's host, https (case url/010).
        getSalesforceBaseUrl: { params: [], returns: 'Url', impl: (ctx) => orgDomainUrl(ctx) },
        getFileFieldURL: {
          params: ['String', 'String'],
          returns: 'String',
          impl: (ctx, a) => {
            // Every field the recordings name is refused; a real file field is a gap (case url/006).
            const id = isNull(a[0]) ? '' : text(a[0]);
            const field = isNull(a[1]) ? null : text(a[1]);
            const object = id.length >= 3 ? ctx.sobjectByKeyPrefix(id.slice(0, 3)) : undefined;
            if (field !== null && object?.fields.some((f) => f.name.toLowerCase() === field.toLowerCase())) {
              throw new NotImplementedError(`Url.getFileFieldURL of ${object.name}.${field}`);
            }
            throw new ApexException('System.HandledException', `Invalid parameter value "${field}" for parameter "fieldName".`);
          },
        },
      },
      instance: {
        getProtocol: { params: [], returns: 'String', impl: (_c, self) => string(state(self).protocol) },
        getHost: { params: [], returns: 'String', impl: (_c, self) => string(state(self).host) },
        getPort: { params: [], returns: 'Integer', impl: (_c, self) => integer(known(state(self), 'getPort()')) },
        getDefaultPort: {
          params: [],
          returns: 'Integer',
          impl: (_c, self) => {
            const p = DEFAULT_PORTS[state(self).protocol.toLowerCase()];
            if (p === undefined) throw new NotImplementedError(`Url.getDefaultPort() of ${state(self).protocol}`);
            return integer(p);
          },
        },
        getPath: { params: [], returns: 'String', impl: (_c, self) => string(state(self).path) },
        getQuery: { params: [], returns: 'String', impl: (_c, self) => stringOrNull(state(self).query) },
        getRef: { params: [], returns: 'String', impl: (_c, self) => stringOrNull(state(self).ref) },
        getFile: { params: [], returns: 'String', impl: (_c, self) => string(state(self).path + (state(self).query === null ? '' : `?${state(self).query}`)) },
        getAuthority: { params: [], returns: 'String', impl: (_c, self) => stringOrNull(state(self).authority) },
        getUserInfo: { params: [], returns: 'String', impl: (_c, self) => stringOrNull(state(self).userInfo) },
        toExternalForm: { params: [], returns: 'String', impl: (_c, self) => string(external(state(self))) },
        toString: { params: [], returns: 'String', impl: (_c: NativeContext, self: Value) => string(external(state(self))) },
        ...identityMethods,
      },
    });
  },
});
