import { describe, expect, it } from 'vitest';
import { richBody, textOfHtml } from './html-body.ts';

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
    expect(richBody('  a\r\nb<br>\nc  ', true)).toEqual({ html: '<html>a<br/>b<br><br/>c</html>', text: 'ab\nc' });
  });

  it('keeps the line breaks when they are off, and a whole document as it is', () => {
    expect(richBody('a\nb', false)).toEqual({ html: '<html>a\nb</html>', text: 'a\nb' });
    expect(richBody('<html><body><p>w</p></body></html>', false)).toEqual({ html: '<html><body><p>w</p></body></html>', text: 'w' });
  });

  it('leaves unread a body that ends with a line break', () => {
    expect(richBody('a\n', true).html).toHaveProperty('unread');
  });
});
