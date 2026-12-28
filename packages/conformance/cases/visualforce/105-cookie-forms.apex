// Cookie printing and SameSite spellings, and whose map getCookies() hands out.
List<String> out = new List<String>();
for (String s : new List<String>{ 'lax', 'STRICT', 'none', 'Secure', '' }) {
    try { out.add('samesite [' + s + '] ' + new Cookie('n', 'v', null, -1, true, s).getSameSite()); } catch (Exception e) { out.add('samesite [' + s + '] ' + e.getTypeName() + ' ' + e.getMessage()); }
}
out.add('full ' + new Cookie('n', 'v', '/x', 60, true, 'Strict', true));
out.add('nulls ' + new Cookie('n', null, null, null, null, null, null));
out.add('raw ' + new Cookie('a b', 'x;y=z', '', -5, false, 'None'));
out.add('debug list ' + new List<Cookie>{ new Cookie('n', 'v', null, 0, false) });
out.add('valueOf ' + String.valueOf(new Cookie('n', 'v', null, 0, false)));
PageReference p = new PageReference('/apex/Sb_Page');
p.setCookies(new List<Cookie>{ new Cookie('a', '1', null, -1, false) });
Map<String, Cookie> one = p.getCookies();
Map<String, Cookie> two = p.getCookies();
out.add('identical ' + (one === two) + ' equal ' + (one == two));
one.put('Mine', new Cookie('other', '2', null, -1, false));
out.add('after put ' + two.keySet() + ' ' + p.getCookies().keySet() + ' ' + (p.getCookies().get('mine') == null ? 'null' : p.getCookies().get('mine').getName()));
one.remove('A');
out.add('after remove ' + p.getCookies().keySet());
try { one.put('n', null); out.add('put null ok ' + one.size()); } catch (Exception e) { out.add('put null ' + e.getTypeName() + ' ' + e.getMessage()); }
Cookie[] held = new Cookie[]{ new Cookie('later', '1', null, -1, false) };
p.setCookies(held);
held.add(new Cookie('after', '1', null, -1, false));
out.add('list copied ' + p.getCookies().containsKey('after'));
for (String s : out) System.debug(s);
