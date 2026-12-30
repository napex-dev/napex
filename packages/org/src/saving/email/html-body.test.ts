import { describe, expect, it } from 'vitest';
import { documentOf, richBody, textOfHtml } from './html-body.ts';

describe('textOfHtml', () => {
  it('drops the tags of tables and styled spans, and a closed line break', () => {
    expect(textOfHtml('<table><tr><td>a</td></tr></table><span style="color: red">b</span><br />c')).toBe('abc');
  });

  it('leaves unread the text of HTML forms no recording shows', () => {
    for (const html of ['<p style="color: red">a</p>', '<!-- c -->a', 'a\tb', '&copy; a', '<p>a</p>\n  \n<p>b</p>']) {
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
