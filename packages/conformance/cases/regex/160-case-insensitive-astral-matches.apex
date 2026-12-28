// case insensitive astral matches: say what the case shows, then show each value with System.debug, one per line.
void m(String p, String s) { System.debug(p + ' ~ ' + s + ' ' + Pattern.matches(p, s)); }

m('(?i)😀 a', '😀 A');
m('(?i)(a)\\1', 'aA');
m('(?i)(?:😀)+x', '😀😀X');
m('(?i)[a-z é]+', 'Ab é');
m('(?i)[a-z]+', '😀');
m('(?iu)😀é', '😀É');
String s = '😀abc😀ABC😀';
Matcher f = Pattern.compile('(?i)abc').matcher(s);
while (f.find()) { System.debug(f.group() + ' ' + f.start() + ' ' + f.end()); }
System.debug(Pattern.compile('(?i)[x-z]').matcher(s).find());
System.debug(Pattern.compile('(?i)😀A').matcher(s).lookingAt());
System.debug(s.replaceAll('(?i)abc', '-'));
System.debug(s.replaceFirst('(?i)abc', '-'));
System.debug(s.split('(?i)B'));
System.debug(Pattern.compile('(?i)b').split(s));
System.debug(Pattern.compile('(?i)abc').matcher(s).replaceAll('+'));
System.debug(Pattern.compile('(?i)abc').matcher(s).replaceFirst('+'));
Matcher r = Pattern.compile('(?i)abc').matcher(s).region(5, 12);
System.debug(r.find() + ' ' + r.start() + ' ' + r.end());
System.debug(s.replaceAll('(?i)\\s*abc\\s*', ''));
Matcher a = Pattern.compile('(?i)(a)\\1').matcher('😀aA😀');
System.debug(a.find() + ' ' + a.group() + ' ' + a.start());
System.debug('😀'.replaceAll('(?i)x*', '-'));
System.debug('a😀'.split('(?i)'));
System.debug(Pattern.compile('(?i)\\B').matcher('😀').replaceAll(':'));
Matcher g = Pattern.compile('(?i)abc').matcher('😀abc').region(1, 5);
System.debug(g.find() + ' ' + g.start());
