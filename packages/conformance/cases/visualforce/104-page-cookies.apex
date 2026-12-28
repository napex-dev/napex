// PageReference.setCookies and getCookies: keys, the apex__ prefix, replacing, nulls.
List<String> out = new List<String>();
PageReference p = new PageReference('/apex/Sb_Page');
Map<String, Cookie> first = p.getCookies();
out.add('empty ' + first + ' ' + first.size());
Cookie a = new Cookie('counter', '1', null, -1, true);
p.setCookies(new Cookie[]{ a });
Map<String, Cookie> got = p.getCookies();
out.add('keys ' + got.keySet() + ' same map ' + (first === got) + ' old size ' + first.size());
Cookie back = got.get('counter');
out.add('by name ' + (back == null ? 'null' : back.getName() + ' ' + back.getValue() + ' ' + back.getPath() + ' ' + back.getMaxAge() + ' ' + back.isSecure() + ' ' + (back === a)));
out.add('by prefixed ' + (got.get('apex__counter') == null ? 'null' : got.get('apex__counter').getName()));
out.add('by upper ' + (got.get('COUNTER') == null ? 'null' : 'found'));
out.add('name after set ' + a.getName());
p.setCookies(new List<Cookie>{ new Cookie('b', '2', null, -1, false) });
out.add('second set ' + p.getCookies().keySet());
p.setCookies(new List<Cookie>{ new Cookie('counter', '3', null, -1, false), new Cookie('Counter', '4', null, -1, false) });
out.add('replace ' + p.getCookies().keySet() + ' ' + (p.getCookies().get('counter') == null ? 'null' : p.getCookies().get('counter').getValue()));
p.setCookies(new List<Cookie>{ new Cookie('a b@c', 'x y@z', null, -1, false), new Cookie('apex__pre', 'v', null, -1, false), new Cookie('gone', null, null, 0, false) });
out.add('odd ' + p.getCookies().keySet());
for (String k : p.getCookies().keySet()) out.add('odd entry ' + k + ' -> ' + p.getCookies().get(k).getName() + ' [' + p.getCookies().get(k).getValue() + ']');
p.setCookies(new List<Cookie>());
out.add('after empty list ' + p.getCookies().size());
try { p.setCookies(null); out.add('set null ok ' + p.getCookies().size()); } catch (Exception e) { out.add('set null ' + e.getTypeName() + ' ' + e.getMessage()); }
try { p.setCookies(new List<Cookie>{ null }); out.add('set null element ok ' + p.getCookies().size()); } catch (Exception e) { out.add('set null element ' + e.getTypeName() + ' ' + e.getMessage()); }
PageReference q = new PageReference('/apex/Sb_Page');
try { q.getCookies().put('direct', new Cookie('direct', 'd', null, -1, false)); out.add('put direct ' + q.getCookies().keySet()); } catch (Exception e) { out.add('put direct ' + e.getTypeName() + ' ' + e.getMessage()); }
out.add('url ' + q.getUrl() + ' headers ' + q.getHeaders().size());
for (String s : out) System.debug(s);
