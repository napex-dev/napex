// clone() of the map getCookies() answers: what it keeps and how it keys.
PageReference p = new PageReference('/apex/Sb_Page');
p.setCookies(new List<Cookie>{ new Cookie('Zed', '1', null, -1, false), new Cookie('alpha', '2', null, -1, false) });
Map<String, Cookie> jar = p.getCookies();
Map<String, Cookie> copy = jar.clone();
System.debug('copy same map ' + (copy === jar) + ' size ' + copy.size());
System.debug('copy keys ' + copy.keySet() + ' print ' + String.valueOf(copy).left(30));
System.debug('upper ' + (copy.get('ZED') == null ? 'null' : copy.get('ZED').getName()) + ' contains ' + copy.containsKey('ALPHA'));
System.debug('same cookie ' + (copy.get('alpha') === jar.get('alpha')));
copy.put('Mid', new Cookie('Mid', '3', null, -1, false));
System.debug('after put copy ' + copy.keySet() + ' source ' + jar.keySet());
copy.put('MID', new Cookie('MID', '4', null, -1, false));
System.debug('after case put ' + copy.size() + ' ' + copy.keySet() + ' ' + copy.get('MID').getValue() + ' ' + copy.get('Mid').getValue() + ' ' + (copy.get('mid') == null));
try { copy.put(null, null); System.debug('null key ok ' + copy.size()); } catch (Exception e) { System.debug('null key ' + e.getTypeName() + ' ' + e.getMessage()); }
try { copy.put('n', null); System.debug('null value ok ' + copy.size()); } catch (Exception e) { System.debug('null value ' + e.getTypeName() + ' ' + e.getMessage()); }
jar.remove('zed');
System.debug('after remove source ' + jar.keySet() + ' copy ' + copy.containsKey('zed'));
