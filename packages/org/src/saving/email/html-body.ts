// The bodies of a logged email with HTML, from a template or a rich text body: the text the org reads out of the HTML, and the HTML as a document, with a tracking image or without (cases dml/1161, 1165, flow answers of #203, #315 and #321).

import { ORGANIZATION_ID } from '../../records/index.ts';
import type { SaveHost } from '../save-host.ts';
import type { Body } from './email-activity.ts';

const HIDDEN = /(<style(?: [^<>]*)?>)[^<]*<\/style>/g;
const LINE_BREAK = /<br>/gi;
const DOCUMENT = /^\s*<(!doctype|html)\b/i;
const MARKUP = /<[^<>]*>/g;
const COMMENTED_TAG = /<!--(?= ?<)|(?<=> ?)-->/g;
const ELEMENT = 'a|abbr|b|big|blockquote|body|center|code|div|em|font|h[123]|head|html|i|label|li|ol|p|s|small|span|strike|strong|style|sub|sup|table|tbody|td|tfoot|th|thead|title|tr|u|ul|DIV|P|STRONG|Span|TABLE|TD|TR';
const EMPTY_ELEMENT = 'br|BR|hr|img|meta';
const ATTRIBUTE = ` (?:align|alt|bgcolor|border|cellpadding|cellspacing|charset|class|color|colspan|content|face|href|http-equiv|id|lang|locked|name|role|size|src|style|target|title|type|valign|width)=(?:"[^"<>]*"|'[^'<>]*')`;
const CONDITIONAL = '!--\\[if !?mso\\]|!\\[if !mso\\]|!\\[endif\\](?:--)?';
const RECORDED = new RegExp(`^<(?:/(?:${ELEMENT})|(?:${ELEMENT})(?:${ATTRIBUTE})*|(?:${EMPTY_ELEMENT})(?:${ATTRIBUTE})*(?: ?/)?|!(?:DOCTYPE|doctype) html|!--(?:[^<>]*--)?|${CONDITIONAL}| [^<>]* )>$`);
const ENTITY = /&(#x[0-9A-Fa-f]+|#[0-9]+|[A-Za-z][A-Za-z0-9]*);/g;
const NAMED = new Map(Object.entries({ amp: '&', lt: '<', gt: '>', quot: '"', nbsp: '\u00a0', copy: '©', reg: '®', euro: '€', ndash: '–', mdash: '—', hellip: '…', lsquo: '‘', rsquo: '’', aelig: 'æ', oslash: 'ø', aring: 'å', apos: '&apos;' }));

const unreadText: Body = { unread: 'the text of a logged email whose HTML holds a form not recorded' };

function decoded(name: string): string | undefined {
  if (!name.startsWith('#')) return NAMED.get(name);
  const code = Number(name.startsWith('#x') ? `0x${name.slice(2)}` : name.slice(1));
  const recorded = code === 10 || (code >= 32 && code < 128) || (code >= 160 && code < 0xd800);
  return recorded ? String.fromCharCode(code) : undefined;
}

export const asSaved = (html: string): string => (DOCUMENT.test(html) ? html.replace(LINE_BREAK, '<br />') : html);

function isRecorded(html: string): boolean {
  const shown = html.replace(HIDDEN, '$1</style>');
  if (/<style[^<>]*>(?!<\/style>)/.test(shown)) return false;
  return (shown.match(MARKUP) ?? []).every((form) => RECORDED.test(form)) && !/[<>]/.test(shown.replace(COMMENTED_TAG, '').replace(MARKUP, ''));
}

export function textOfHtml(html: string): Body {
  if (!isRecorded(html)) return unreadText;
  const stripped = html
    .replace(HIDDEN, '\n')
    .replace(LINE_BREAK, '\n')
    .replace(MARKUP, '')
    .replace(/ {2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^[ \n]+|[ \n]+$/g, '');
  if (/^[\t\r]|[\t\r]$/.test(stripped) || [...stripped.matchAll(ENTITY)].some(([, name]) => decoded(name!) === undefined)) return unreadText;
  return stripped.replace(ENTITY, (_, name: string) => decoded(name)!);
}

export function richBody(written: string, lineBreaks: boolean): { body: Body; text: Body } {
  const cut = written.replace(/^ +| +$/g, '');
  const unread = (what: string) => ({ unread: `the ${what} of a logged email whose rich text body is of a form not recorded` });
  if (/^[\r\n]|[\r\n]$/.test(cut)) return { body: unread('HtmlBody'), text: unread('text') };
  const body = lineBreaks ? cut.replace(/\r?\n/g, '<br/>') : cut;
  return { body, text: textOfHtml(body) };
}

export function documentOf(html: string, image = ''): Body {
  if (!/<\/?(html|body)\b/i.test(html)) return `<html>${html}${image}</html>`;
  if (!html.startsWith('<html>') || html.split('</body>').length !== 2) return { unread: 'the HtmlBody of a logged email whose HTML is a document of a form not recorded' };
  return html.replace('</body>', () => `${image}</body>`);
}

export function trackedHtml(host: SaveHost, html: string): Body {
  const domain = host.formulas.program.orgDomain();
  if (!domain) return { unread: 'the HtmlBody of a logged email with a tracking image, in a schema that holds no org domain' };
  const id = ORGANIZATION_ID.slice(3, 15);
  return documentOf(html, `<img alt="" src="https://${domain}/servlet/servlet.ImageServer?oid=00D${id}&esid=018${id}&from=int">`);
}
