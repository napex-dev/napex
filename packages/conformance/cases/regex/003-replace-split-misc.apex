Matcher m = Pattern.compile('(\\d)').matcher('a1b22c');
System.debug(m.replaceAll('<$1>'));
System.debug(m.replaceAll('#'));
System.debug(m.replaceFirst('#'));
System.debug(m.replaceFirst('<$1$1>'));
System.debug(Pattern.compile('\\s+').split('a  b c'));
System.debug(Pattern.compile(',').split('a,b,,c,,'));
System.debug(Pattern.compile(',').split('a,b,,c,,', 0));
System.debug(Pattern.compile(',').split('a,b,,c,,', -1));
System.debug(Pattern.compile(',').split('a,b,c', 2));
System.debug(Pattern.quote('a.b'));
System.debug(Pattern.matches(Pattern.quote('a.b'), 'a.b'));
System.debug(Pattern.matches(Pattern.quote('a.b'), 'axb'));
System.debug('a1b2'.replaceAll('[0-9]', '-'));
System.debug('a1b2'.replaceFirst('[0-9]', '-'));
System.debug('a1b2'.replaceAll('([a-z])([0-9])', '$2$1'));
System.debug('a.b'.replaceAll('\\.', '\\\\'));
System.debug('a$b'.replaceAll('\\$', 'S'));
try { System.debug('a1'.replaceAll('1', '$2')); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { System.debug('a1'.replaceAll('1', '\\')); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
Matcher e = Pattern.compile('x*').matcher('');
System.debug(e.matches());
System.debug(Pattern.compile('a+').matcher('caaab').replaceAll('X'));
Matcher g = Pattern.compile('(?<year>\\d{4})-(?<mon>\\d{2})').matcher('2024-05');
System.debug(g.matches());
System.debug(g.group(1));
Matcher all = Pattern.compile('o').matcher('foo boo');
Integer c = 0;
while (all.find()) { c++; }
System.debug(c);
