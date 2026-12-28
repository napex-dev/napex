// PageReference.getHeaders(): what a constructed or named page holds, and how its map keys.
List<String> out = new List<String>();
PageReference p = new PageReference('/apex/Sb_Page?a=1');
Map<String, String> h = p.getHeaders();
out.add('empty ' + h + ' ' + h.size());
p.getHeaders().put('X-Forwarded-For', '203.0.113.9');
out.add('same map ' + (h === p.getHeaders()) + ' ' + h.size());
out.add('exact ' + p.getHeaders().get('X-Forwarded-For') + ' lower ' + p.getHeaders().get('x-forwarded-for') + ' contains ' + h.containsKey('X-FORWARDED-FOR'));
h.put('x-forwarded-for', 'second');
out.add('case put ' + h.size() + ' ' + h.keySet() + ' ' + h.get('X-Forwarded-For'));
h.put('B', '2');
try { h.put('a', null); out.add('null value ok ' + h.size()); } catch (Exception e) { out.add('null value ' + e.getTypeName() + ' ' + e.getMessage() + ' ' + h.size()); }
h.put('a', '1');
out.add('print ' + h);
out.add('missing ' + h.get('Host'));
try { h.put(null, 'n'); out.add('null key ' + h.get(null) + ' ' + h.size()); } catch (Exception e) { out.add('null key ' + e.getTypeName() + ' ' + e.getMessage()); }
out.add('url unchanged ' + p.getUrl() + ' ' + p.getParameters().size());
out.add('other page ' + new PageReference('/apex/Sb_Page').getHeaders().size());
out.add('named ' + Page.Sb_Page.getHeaders());
for (String s : out) System.debug(s);
List<String> more = new List<String>();
Map<String, String> again = p.getHeaders();
more.add('identical ' + (h === again) + ' equal ' + (h == again));
again.remove('b');
more.add('removed ' + h.size() + ' ' + h.containsKey('B'));
try { h.putAll(new Map<String, String>{ 'z' => null }); more.add('putAll null ok ' + h.size()); } catch (Exception e) { more.add('putAll null ' + e.getTypeName() + ' ' + e.getMessage()); }
h.put('Empty', '');
more.add('empty value [' + h.get('empty') + ']');
Map<String, String> copy = h.clone();
try { copy.put('c', null); more.add('clone null ok ' + copy.size() + ' ' + copy.get('x-forwarded-for')); } catch (Exception e) { more.add('clone null ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : more) System.debug(s);
