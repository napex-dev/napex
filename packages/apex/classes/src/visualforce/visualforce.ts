// Visualforce page references and messages: Page.<name>, PageReference, currentPage (cases visualforce/*); unrecorded forms are a gap.
import { ApexException, NotImplementedError, boolean, defineNativeClasses, string, typeNameOf, type ApexObject, type NativeContext, type Value, stringIn } from '@napex/apex-model';
import { HashStore } from '@napex/apex-values';
import { cookieName } from './cookie.ts';

interface PageState {
  url: string | null;
  initial: [string, string][];
  params: Value | null;
  redirect: boolean;
  headers?: HashStore;
  cookies?: HashStore;
}

const PAGES = new Set(['changepassword', 'forgotpasswordconfirm']);

function platformNull(position: number): ApexException {
  const err = new ApexException('System.NullPointerException', `Argument ${position} cannot be null`);
  err.externalEntryOnly = true;
  return err;
}

const CURRENT_PAGE = {};
const MESSAGES = {};
const messages = (ctx: NativeContext): Value => ctx.runState(MESSAGES, () =>
  ctx.construct({ name: 'List', args: [{ name: 'ApexPages.Message', args: [] }] }, []));
export function addPageError(ctx: NativeContext, text: string, onField: boolean): void {
  const message = ctx.construct({ name: 'ApexPages.Message', args: [] }, [ctx.enumValue('ApexPages.Severity', 'ERROR'), string(text)]);
  if (onField && message?.t === 'Ref') message.v.fields.set('onField', boolean(true));
  ctx.call(messages(ctx), 'add', [message]);
}

const current = (ctx: NativeContext): { page: Value } => ctx.runState(CURRENT_PAGE, () => ({ page: null as Value }));

const stateOf = (self: Value): PageState => (self as { v: ApexObject }).v.native as PageState;
const mapType = { name: 'Map', args: [{ name: 'String', args: [] }, { name: 'String', args: [] }] };
const pageType = { name: 'PageReference', args: [] };

const decode = (s: string): string => decodeURIComponent(s.replace(/\+/g, ' '));

function queryOf(url: string): [string, string][] {
  const q = url.indexOf('?');
  if (q < 0) return [];
  return url
    .slice(q + 1)
    .split('&')
    .filter((p) => p !== '')
    .map((p) => {
      const eq = p.indexOf('=');
      return eq < 0 ? [decode(p), ''] : [decode(p.slice(0, eq)), decode(p.slice(eq + 1))];
    });
}

export const pageValue = (ctx: NativeContext, url: string, redirect = false): Value => ctx.newObject(pageType, { url, initial: queryOf(url), params: null, redirect } satisfies PageState);

const folded = (k: Value): Value => (k?.t === 'String' ? string(k.v.toLowerCase()) : k);

class CaseInsensitiveStore extends HashStore {
  protected override hashOf(ctx: NativeContext, key: Value): number {
    return super.hashOf(ctx, folded(key));
  }

  protected override matches(ctx: NativeContext, key: Value, held: Value): boolean {
    return super.matches(ctx, folded(key), folded(held));
  }
}

const nullKey = () => new ApexException('System.NullPointerException', 'Key value cannot be null.');

const single = (mapped: string, or: string): string => (mapped.length === String.fromCodePoint(mapped.codePointAt(0)!).length ? mapped : or);

const ignoringCase = (name: string): string => Array.from(name, (c) => {
  const upper = single(c.toUpperCase(), c);
  return upper === '\u0130' ? 'i' : single(upper.toLowerCase(), upper);
}).join('');

function byCodePoint(a: string, b: string): number {
  for (let i = 0; i < a.length && i < b.length; i++) {
    const difference = a.codePointAt(i)! - b.codePointAt(i)!;
    if (difference !== 0) return difference;
  }
  return a.length - b.length;
}

const foldedName = (k: Value): Value => (k?.t === 'String' ? string(ignoringCase(k.v)) : k);

class SortedStore extends HashStore {
  protected override hashOf(ctx: NativeContext, key: Value): number {
    return super.hashOf(ctx, foldedName(key));
  }

  protected override matches(ctx: NativeContext, key: Value, held: Value): boolean {
    return super.matches(ctx, foldedName(key), foldedName(held));
  }

  override entries(): ReturnType<HashStore['entries']> {
    const name = (e: { key: Value }) => ignoringCase(stringIn(e.key) ?? '');
    return super.entries().sort((a, b) => byCodePoint(name(a), name(b)));
  }
}

class HeaderStore extends SortedStore {
  override put(ctx: NativeContext, key: Value, value: Value): Value | undefined {
    if (key === null) {
      if (value === null) throw new NotImplementedError('getHeaders().put(null, null)', ctx.loc);
      throw nullKey();
    }
    if (value === null) throw new ApexException('System.NullPointerException', `Value for header '${ctx.toString(key)}' cannot be null.`);
    return super.put(ctx, key, value);
  }
}

class CookieStore extends SortedStore {
  override put(ctx: NativeContext, key: Value, value: Value): Value | undefined {
    if (key === null) throw nullKey();
    return super.put(ctx, key, value);
  }
}

const headers = (ctx: NativeContext, self: Value): Value => ctx.newObject(mapType, { store: (stateOf(self).headers ??= new HeaderStore()) });

const cookieStore = (self: Value): HashStore => (stateOf(self).cookies ??= new CookieStore());

const cookies = (ctx: NativeContext, self: Value): Value => ctx.newObject({ name: 'Map', args: [{ name: 'String', args: [] }, { name: 'Cookie', args: [] }] }, { store: cookieStore(self) });

function setCookies(ctx: NativeContext, self: Value, list: Value): void {
  if (list === null) return;
  const it = ctx.call(list, 'iterator', []);
  while ((ctx.call(it, 'hasNext', []) as { v: boolean }).v) {
    const cookie = ctx.call(it, 'next', []);
    if (cookie !== null) cookieStore(self).put(ctx, string(cookieName(cookie)), cookie);
  }
}

function parameters(ctx: NativeContext, self: Value): Value {
  const s = stateOf(self);
  if (!s.params) {
    s.params = ctx.newObject(mapType, { store: new CaseInsensitiveStore() });
    for (const [k, v] of s.initial) ctx.call(s.params, 'put', [string(k), string(v)]);
  }
  return s.params;
}

function urlOf(ctx: NativeContext, self: Value): string | null {
  const s = stateOf(self);
  if (!s.params || s.url === null) return s.url;
  const keys = ctx.call(ctx.call(s.params, 'keySet', []), 'iterator', []);
  const names: string[] = [];
  while ((ctx.call(keys, 'hasNext', []) as { v: boolean }).v) names.push(ctx.toString(ctx.call(keys, 'next', [])));
  const encode = (text: string) => encodeURIComponent(text).replace(/%20/g, '+');
  const pairs = names.sort().map((k) => `${encode(k)}=${encode(ctx.toString(ctx.call(s.params!, 'get', [string(k)])))}`);
  const path = s.url.split('?')[0]!;
  return pairs.length ? `${path}?${pairs.join('&')}` : path;
}

const outsideTest = () => new ApexException('System.StringException', 'Test.setCurrentPage() can only be called from testMethods');

function currentPage(ctx: NativeContext, member: string): Value {
  if (!ctx.runningTest()) {
    if (member.startsWith('ApexPages.') && ctx.runningLive()) throw new NotImplementedError(`${member} in a component's call`, ctx.loc);
    return null;
  }
  return current(ctx).page ??= ctx.newObject(pageType, { url: null, initial: [], params: null, redirect: false } satisfies PageState);
}

const setCurrentPage = {
  params: ['PageReference'],
  returns: 'void',
  impl: (ctx: NativeContext, [page]: Value[]) => {
    if (!ctx.runningTest()) throw outsideTest();
    if (!page) throw new NotImplementedError('Test.setCurrentPage(null)', ctx.loc);
    current(ctx).page = page;
  },
};

export const visualforceClasses = defineNativeClasses({
  name: 'apex-classes/visualforce',
  register(r) {
    r.defineClass('PageReference', {
      namespace: 'System',
      aliases: ['ApexPages.PageReference'],
      constructors: [
        {
          params: ['String'],
          impl: (ctx, self, [url]) => {
            if (url?.t !== 'String') throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
            self.native = { url: url.v, initial: queryOf(url.v), params: null, redirect: false } satisfies PageState;
          },
        },
      ],
      instance: {
        toString: { params: [], returns: 'String', impl: (ctx: NativeContext, self: Value) => string(`System.PageReference[${urlOf(ctx, self)}]`) },
        getUrl: { params: [], returns: 'String', impl: (ctx, self) => {
          const url = urlOf(ctx, self);
          return url === null ? null : string(url);
        } },
        getParameters: { params: [], returns: 'Map<String,String>', impl: (ctx, self) => parameters(ctx, self) },
        getHeaders: { params: [], returns: 'Map<String,String>', impl: (ctx, self) => headers(ctx, self) },
        getCookies: { params: [], returns: 'Map<String,Cookie>', impl: (ctx, self) => cookies(ctx, self) },
        setCookies: { params: ['List<Cookie>'], returns: 'void', impl: (ctx, self, [list]) => setCookies(ctx, self, list!) },
        getRedirect: { params: [], returns: 'Boolean', impl: (_ctx, self) => boolean(stateOf(self).redirect) },
        setRedirect: {
          params: ['Boolean'],
          returns: 'PageReference',
          impl: (ctx, self, [redirect]) => {
            if (redirect?.t !== 'Boolean') throw new NotImplementedError('PageReference.setRedirect(null)', ctx.loc);
            stateOf(self).redirect = redirect.v;
            return self;
          },
        },
      },
    });
    r.defineClass('Page', {
      namespace: 'System',
      staticLookup: (ctx, name) => {
        if (!PAGES.has(name.toLowerCase()) && !ctx.hasPage(name)) throw new NotImplementedError(`Page.${name}: no recording of this page`, ctx.loc);
        return { type: 'PageReference', value: pageValue(ctx, `/apex/${name.toLowerCase()}`) };
      },
    });
    r.defineClass('Test', {
      statics: {
        setCurrentPage,
        setCurrentPageReference: setCurrentPage,
      },
    });
    r.defineClass('System', {
      statics: { currentPageReference: { params: [], returns: 'PageReference', impl: (ctx) => currentPage(ctx, 'System.currentPageReference()') } },
    });
    r.defineClass('ApexPages.Severity', { namespace: 'System', enumValues: ['CONFIRM', 'ERROR', 'FATAL', 'INFO', 'WARNING'] });
    r.defineClass('ApexPages.Message', {
      namespace: 'System',
      constructors: [{
        params: ['ApexPages.Severity', 'String'],
        impl: (_, self, [severity, summary]) => {
          if (!severity) throw platformNull(1);
          if (!summary) throw platformNull(2);
          self.fields.set('severity', severity);
          self.fields.set('summary', summary);
          self.fields.set('detail', summary);
        },
      }, {
        params: ['ApexPages.Severity', 'String', 'String'],
        impl: (ctx, self, [severity, summary, detail]) => {
          if (!severity) throw platformNull(1);
          if (!summary) throw platformNull(2);
          self.fields.set('severity', severity);
          self.fields.set('summary', summary);
          if (!detail) throw new NotImplementedError('ApexPages.Message with a null detail', ctx.loc);
          self.fields.set('detail', detail);
        },
      }],
      instance: {
        getDetail: { params: [], returns: 'String', impl: (_, self) => self?.t === 'Ref' ? self.v.fields.get('detail') ?? null : null },
        getComponentLabel: { params: [], returns: 'String', impl: (ctx, self) => {
          if (self?.t === 'Ref' && self.v.fields.has('onField')) throw new NotImplementedError('getComponentLabel() of a field error', ctx.loc);
          return null;
        } },
        toString: { params: [], returns: 'String', impl: (_: unknown, self: Value) => string(`ApexPages.Message["${self?.t === 'Ref' && self.v.fields.get('summary')?.t === 'String' ? (self.v.fields.get('summary') as { v: string }).v : ''}"]`) },
        getSummary: { params: [], returns: 'String', impl: (_, self) => self?.t === 'Ref' ? self.v.fields.get('summary') ?? null : null },
        getSeverity: { params: [], returns: 'ApexPages.Severity', impl: (_, self) => self?.t === 'Ref' ? self.v.fields.get('severity') ?? null : null },
      },
    });
    r.defineClass('ApexPages', {
      namespace: 'System',
      statics: {
        currentPage: { params: [], returns: 'PageReference', impl: (ctx) => currentPage(ctx, 'ApexPages.currentPage()') },
        hasMessages: [
          { params: [], returns: 'Boolean', impl: (ctx) => {
            const size = ctx.call(messages(ctx), 'size', []);
            return boolean(size?.t === 'Integer' && size.v > 0);
          } },
          { params: ['ApexPages.Severity'], returns: 'Boolean', impl: (ctx, [severity]) => {
            if (severity === null || severity === undefined) throw new NotImplementedError('ApexPages.hasMessages(null)', ctx.loc);
            const it = ctx.call(messages(ctx), 'iterator', []);
            while ((ctx.call(it, 'hasNext', []) as { v: boolean }).v) {
              const m = ctx.call(it, 'next', []) as { v: ApexObject };
              if (m.v.fields.get('severity') === severity || (severity.t === 'Ref' && ctx.equals(m.v.fields.get('severity') ?? null, severity))) return boolean(true);
            }
            return boolean(false);
          } },
        ],
        addMessage: { params: ['ApexPages.Message'], returns: 'void', impl: (ctx, args) => {
            if (!ctx.runningTest()) throw new ApexException('System.FinalException', 'ApexPages.addMessage can only be called from a Visualforce page');
            ctx.call(messages(ctx), 'add', args);
          } },
        addMessages: { params: ['Exception'], returns: 'void', impl: (ctx, [e]) => {
            if (e === null || e === undefined) throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
            let summaries: string[];
            if (/^(system\.)?dmlexception$/i.test(typeNameOf(e))) {
              const n = (ctx.call(e, 'getNumDml', []) as { v: number }).v;
              summaries = [...new Set(Array.from({ length: n }, (_, i) => stringIn(ctx.call(e, 'getDmlMessage', [{ t: 'Integer', v: i }])) ?? ''))];
            } else summaries = [stringIn(ctx.call(e, 'getMessage', [])) ?? 'Script-thrown exception'];
            for (const s of summaries) ctx.call(messages(ctx), 'add', [ctx.construct({ name: 'ApexPages.Message', args: [] }, [ctx.enumValue('ApexPages.Severity', 'ERROR'), string(s)])]);
          } },
        getMessages: { params: [], returns: 'List<ApexPages.Message>', impl: messages },
      },
    });
  },
});
