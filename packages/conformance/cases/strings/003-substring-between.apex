System.debug('SELECT Id, Name FROM Account'.substringBetween('SELECT ', ' FROM '));
System.debug('a[b]c[d]e'.substringBetween('[', ']'));
System.debug('a[b]c'.substringBetween('['));
System.debug('a|b|c'.substringBetween('|'));
System.debug('abc'.substringBetween('x', 'c'));
System.debug('abc'.substringBetween('a', 'x'));
System.debug('abc'.substringBetween('a', 'a'));
System.debug('abab'.substringBetween('a', 'b'));
System.debug('abc'.substringBetween('b', 'b'));
System.debug('abc'.substringBetween('', ''));
System.debug('abc'.substringBetween('', 'c'));
System.debug('abc'.substringBetween('a', ''));
System.debug('<<a>>'.substringBetween('<<', '>>'));
System.debug('a[]c'.substringBetween('[', ']') == '');
System.debug('[a]'.substringBetween('[', '[ '));
System.debug('xAbcAy'.substringBetween('a', 'A'));
try { System.debug('abc'.substringBetween(null, 'c')); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { System.debug('abc'.substringBetween('a', null)); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { System.debug('abc'.substringBetween(null)); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { String n = null; System.debug(n.substringBetween('a', 'c')); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
