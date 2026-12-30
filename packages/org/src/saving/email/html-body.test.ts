import { describe, expect, it } from 'vitest';
import { asSaved, documentOf, richBody, textOfHtml } from './html-body.ts';

describe('textOfHtml', () => {
  it('drops every tag and comment, whatever its kind, and reads <br> alone as a line break', () => {
    expect(textOfHtml('<!DOCTYPE html><table id="t"><tr><td>a</td></tr></table><!-- c --><font face="x">b</font><BR>c<br />d<br style="x: y">e')).toBe('ab\ncde');
    expect(textOfHtml('x < y & z > w')).toBe('x w');
    expect(textOfHtml('a<!-- <p>b</p> -->')).toBe('a<!-- b -->');
  });

  it('reads a style element, with what it holds, as a line break', () => {
    expect(textOfHtml('a<style type="text/css">\np > a { c: d }\n</style>b')).toBe('a\nb');
  });

  it('reads <br> in a whole document as the org saves it, closed', () => {
    expect(textOfHtml(asSaved('<!doctype html><p>a<br>b</p>'))).toBe('ab');
    expect(textOfHtml(asSaved('<p>a<br>b</p>'))).toBe('a\nb');
  });

  it('cuts runs of spaces and of line breaks, and keeps tabs, carriage returns and no-break spaces', () => {
    expect(textOfHtml('<p>a</p>\n    \n  <p>b\tc\r\nd</p>\n\n\n\n&nbsp;')).toBe('a\n \n b\tc\r\nd\n\n\u00a0');
  });

  it('decodes the entities once', () => {
    expect(textOfHtml('&quot;&#39;&#x41; &amp;quot; &apos; &copy;')).toBe('"\'A &quot; &apos; ©');
  });

  it('leaves unread the text of markup no recording shows', () => {
    const comments = ['a<!-- x > y -->b', 'a<!-- note <p>x</p> -->', 'a<![CDATA[x>y]]>', '<!--[if gte mso 9]>x<![endif]-->', '<!DOCTYPE svg>a', '<?xml version="1.0"?>a'];
    const tags = ['<noscript>a</noscript>', '<video>a</video>', '<EM>a</EM>', 'a</br>b', 'a<span/>b', '<p data-x="1">a</p>', '<p CLASS="c">a</p>', '<p hidden>a</p>', '<p class=c>a</p>', '<p  class="c">a</p>'];
    for (const html of [...comments, ...tags, 'a<b', 'a > b', 'a <= b >= c', '<style><p></style>a']) {
      expect(textOfHtml(html), html).toHaveProperty('unread');
    }
  });

  it('leaves unread the text of HTML forms no recording shows', () => {
    for (const html of ['<script>a</script>', '<html xmlns="x">a</html>', 'a<br >b', '<span title="x > y">a</span>', '&frac12;', '&#150;', '\ta']) {
      expect(textOfHtml(html), html).toHaveProperty('unread');
    }
  });
});

describe('richBody', () => {
  it('cuts the spaces around the body and writes its line breaks as tags, which the text leaves out', () => {
    expect(richBody('  a\r\nb<br>\nc  ', true)).toEqual({ body: 'a<br/>b<br><br/>c', text: 'ab\nc' });
  });

  it('keeps the line breaks when they are off', () => {
    expect(richBody('a\nb', false)).toEqual({ body: 'a\nb', text: 'a\nb' });
  });

  it('leaves unread a body that ends with a line break', () => {
    expect(richBody('a\n', true).body).toHaveProperty('unread');
  });
});

describe('documentOf', () => {
  it('wraps what is no document, and puts the image before the end of the body of one', () => {
    expect(documentOf('<p>w</p>', '<img>')).toBe('<html><p>w</p><img></html>');
    expect(documentOf('<html><body>w</body></html>')).toBe('<html><body>w</body></html>');
    expect(documentOf('<html><body>w</body></html>', '<img>')).toBe('<html><body>w<img></body></html>');
  });
});
