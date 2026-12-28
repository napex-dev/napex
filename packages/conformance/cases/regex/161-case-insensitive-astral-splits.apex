// case insensitive astral splits: say what the case shows, then show each value with System.debug, one per line.
void m(String p, String s) { System.debug(p + ' ~ ' + s + ' ' + Pattern.matches(p, s)); }

m('(?i)(.)\\1', '😀😀');
m('(?i).', '😀');
m('(?i)..', '😀');
m('(?i)[^a]', '😀');
m('(?i)\\W', '😀');
m('(?i)\\D', '😀');
m('(?i)\\S', '😀');
m('(?i)\\P{Alpha}', '😀');
m('(?i)[^a]{2}', '😀');
m('(?i)😀+', '😀😀');
m('(?i)[😀]', '😀');
m('(?i)[😀a]+', 'A😀');
m('(?is)<b>.*?</b>', '<B>😀</B>');
System.debug(Pattern.compile('(?i).').matcher('😀').find());
System.debug(Pattern.compile('(?i).$').matcher('a😀').lookingAt());
System.debug('😀a'.replaceAll('(?i).', 'x'));
System.debug('😀a'.replaceFirst('(?i)[^z]', 'x'));
System.debug('😀a😀'.split('(?i)[^a]'));
System.debug(Pattern.compile('(?i).').split('a😀'));
System.debug(Pattern.compile('(?i)\\W').matcher('a😀b').replaceAll('x'));
System.debug(Pattern.compile('(?i).').matcher('😀a').replaceFirst('x'));
Matcher r = Pattern.compile('(?i).').matcher('a😀b').region(1, 3);
System.debug(r.find() + ' ' + r.start() + ' ' + r.end());
String html = 'Ærø 😀 <STYLE media="é">a</Style >';
System.debug(html.replaceAll('(?is)<style\\b[^>]*>.*?</style\\s*>', ' '));
