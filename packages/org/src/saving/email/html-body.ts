// The bodies of a logged email with HTML, from a template or a rich text body: the text the org reads out of the HTML, and the HTML as a document, with a tracking image or without (cases dml/1161, 1165, flow answers of #203 and #315).

import { ORGANIZATION_ID } from '../../records/index.ts';
import type { SaveHost } from '../save-host.ts';
import type { Body } from './email-activity.ts';

const TAGS = /<\/?(p|b|br|div|h1|ul|li|html|head|body|table|tr|td)>|<a href="[^"<>]*">|<\/a>|<span style="[^"<>]*">|<\/span>/g;
const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&nbsp;': '\u00a0' };

const unreadText: Body = { unread: 'the text of a logged email whose template HTML holds a form not recorded' };

export function textOfHtml(html: string): Body {
  const stripped = html
    .replace(/<style>[^<]*<\/style>/g, '')
    .replace(/<br>/g, '\n')
    .replace(/<br ?\/>/g, '')
    .replace(TAGS, '');
  if (/[<\t\r]|\n +\n|&(?!(amp|lt|gt|nbsp);)/.test(stripped)) return unreadText;
  return stripped
    .replace(/ {2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^[ \n]+|[ \n]+$/g, '')
    .replace(/&(amp|lt|gt|nbsp);/g, (entity) => ENTITIES[entity]!);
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
