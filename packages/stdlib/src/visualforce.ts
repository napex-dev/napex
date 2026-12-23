// Visualforce page references: Page.<name>, PageReference, Test.setCurrentPage, System.currentPageReference, ApexPages.currentPage (cases visualforce/100, tests/Tst_B3_PageReference).
// What no recording shows is a gap: other pages, getUrl after changing the parameters, a null URL.

import { ApexException, NotImplementedError, boolean, definePlugin, string, typeNameOf, type ApexObject, type NativeContext, type Value } from '@napex/plugin-api';
import { HashStore } from './collections-store.ts';

interface PageState {
  url: string | null;
  /** The parameters of the URL as written, to tell whether getParameters() was changed. */
  initial: [string, string][];
  params: Value | null;
  redirect: boolean;
}

/** The pages a recording shows: `Page.Sb_Page` is the lowercase `/apex/sb_page`; `ChangePassword` and `ForgotPasswordConfirm` ship with Experience Cloud (communities/100). */
const PAGES = new Set(['sb_page', 'changepassword', 'forgotpasswordconfirm']);

/** A null constructor argument: the platform refuses before any Apex frame, so a test result names only the external entry point. */
function platformNull(position: number): ApexException {
  const err = new ApexException('System.NullPointerException', `Argument ${position} cannot be null`);
  err.externalEntryOnly = true;
  return err;
}

const CURRENT_PAGE = {};
const MESSAGES = {};
const messages = (ctx: NativeContext): Value => ctx.runState(MESSAGES, () =>
  ctx.construct({ name: 'List', args: [{ name: 'ApexPages.Message', args: [] }] }, []));
/** An ERROR message of the page, for a whole record or for one of its fields. */
export function addPageError(ctx: NativeContext, text: string, onField: boolean): void {
  const message = ctx.construct({ name: 'ApexPages.Message', args: [] }, [ctx.enumValue('ApexPages.Severity', 'ERROR'), string(text)]);
  if (onField && message?.t === 'Ref') message.v.fields.set('onField', boolean(true));
  ctx.call(messages(ctx), 'add', [message]);
}

const current = (ctx: NativeContext): { page: Value } => ctx.runState(CURRENT_PAGE, () => ({ page: null as Value }));

/** The URL of the page a test set with Test.setCurrentPage, null when there is none. */
export function currentPageUrl(ctx: NativeContext): string | null {
  const page = current(ctx).page;
  return page ? urlOf(ctx, page) : null;
}

const stateOf = (self: Value): PageState => (self as { v: ApexObject }).v.native as PageState;
const mapType = { name: 'Map', args: [{ name: 'String', args: [] }, { name: 'String', args: [] }] };
const pageType = { name: 'PageReference', args: [] };

const decode = (s: string): string => decodeURIComponent(s.replace(/\+/g, ' '));

/** The `name=value` pairs after the `?` of a URL. */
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

/** Parameter names compare ignoring case and keep their first spelling (case tests/Tst_PageParameterCase). */
class ParameterStore extends HashStore {
  protected override hashOf(ctx: NativeContext, key: Value): number {
    return super.hashOf(ctx, folded(key));
  }

  protected override matches(ctx: NativeContext, key: Value, held: Value): boolean {
    return super.matches(ctx, folded(key), folded(held));
  }
}

function parameters(ctx: NativeContext, self: Value): Value {
  const s = stateOf(self);
  if (!s.params) {
    s.params = ctx.newObject(mapType, { store: new ParameterStore() });
    for (const [k, v] of s.initial) ctx.call(s.params, 'put', [string(k), string(v)]);
  }
  return s.params;
}

/**
 * The URL as written while the parameters are as written. Once the parameters are fetched it is rebuilt after the path
 * with the names sorted and spaces as `+` (case visualforce/100).
 */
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

/** Test.setCurrentPage and the page getters answer to the same refusal outside a test (case visualforce/100). */
const outsideTest = () => new ApexException('System.StringException', 'Test.setCurrentPage() can only be called from testMethods');

function currentPage(ctx: NativeContext, member: string): Value {
  // System.currentPageReference() answers null outside a test (case visualforce/100); ApexPages.currentPage() is unrecorded and keeps the refusal.
  if (!ctx.runningTest()) {
    if (member.startsWith('System.')) return null;
    if (ctx.runningLive?.()) throw new NotImplementedError(`${member} in a component's call`, ctx.loc);
    throw outsideTest();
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

export const visualforcePlugin = definePlugin({
  name: 'stdlib/visualforce',
  register(r) {
    r.defineClass('PageReference', {
      namespace: 'System',
      // ApexPages.PageReference is the same type (case tests/Tst_ApexPagesAction qualifiedPageReference).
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
        // A page of the project's own source is the same `/apex/<name>`; only a page that is in neither is a gap.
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
      // tests/Tst_ApexPagesMessageDetail: the detail is the summary when none is given; a null severity or summary is an NPE naming the argument.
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
          // Whether a message of that severity was added (case tests/Tst_ApexPagesMessages).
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
        // Outside a test the messages belong to a page (visualforce/101).
        addMessage: { params: ['ApexPages.Message'], returns: 'void', impl: (ctx, args) => {
            if (!ctx.runningTest()) throw new ApexException('System.FinalException', 'ApexPages.addMessage can only be called from a Visualforce page');
            ctx.call(messages(ctx), 'add', args);
          } },
        // tests/Tst_ApexPagesAddMessages: an ERROR message of the exception's message ("Script-thrown exception" when it has none); a DmlException gives one per distinct DML message.
        addMessages: { params: ['Exception'], returns: 'void', impl: (ctx, [e]) => {
            if (e === null || e === undefined) throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
            const text = (v: Value) => (v?.t === 'String' ? v.v : null);
            let summaries: string[];
            if (/^(system\.)?dmlexception$/i.test(typeNameOf(e))) {
              const n = (ctx.call(e, 'getNumDml', []) as { v: number }).v;
              summaries = [...new Set(Array.from({ length: n }, (_, i) => text(ctx.call(e, 'getDmlMessage', [{ t: 'Integer', v: i }])) ?? ''))];
            } else summaries = [text(ctx.call(e, 'getMessage', [])) ?? 'Script-thrown exception'];
            for (const s of summaries) ctx.call(messages(ctx), 'add', [ctx.construct({ name: 'ApexPages.Message', args: [] }, [ctx.enumValue('ApexPages.Severity', 'ERROR'), string(s)])]);
          } },
        getMessages: { params: [], returns: 'List<ApexPages.Message>', impl: messages },
      },
    });
  },
});
