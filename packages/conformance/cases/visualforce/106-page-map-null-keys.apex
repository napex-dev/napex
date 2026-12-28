// Null keys in the maps a page hands out, and identity of a map held twice.
List<String> out = new List<String>();
Map<String, String> own = new Map<String, String>();
Map<String, String> alias = own;
out.add('own map identical ' + (own === alias));
PageReference p = new PageReference('/apex/Sb_Page');
Map<String, String> h = p.getHeaders();
Map<String, String> held = h;
out.add('held headers identical ' + (h === held));
try { out.add('header get ' + h.get(null) + ' ' + h.containsKey(null) + ' ' + h.remove(null)); } catch (Exception e) { out.add('header get ' + e.getTypeName() + ' ' + e.getMessage()); }
Map<String, Cookie> c = p.getCookies();
try { c.put(null, new Cookie('n', 'v', null, -1, false)); out.add('cookie null key ' + c.size() + ' ' + p.getCookies().keySet()); } catch (Exception e) { out.add('cookie null key ' + e.getTypeName() + ' ' + e.getMessage()); }
try { c.put('z', null); out.add('cookie null value ' + p.getCookies().containsKey('z')); } catch (Exception e) { out.add('cookie null value ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
