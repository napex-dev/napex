// case insensitive non ascii methods: say what the case shows, then show each value with System.debug, one per line.
String html = 'Zoë <STYLE media="é">\n.a { content: “ß”; }\n</Style > Ærø';
System.debug(html.replaceAll('(?is)<style\\b[^>]*>.*?</style\\s*>', ' '));
System.debug(html.replaceFirst('(?i)zoë', 'x'));
System.debug(html.replaceFirst('(?i)ZOë', 'x'));
System.debug('aÉbébEcſdſ'.split('(?i)é'));
System.debug('aSbſcsd'.split('(?i)s'));
System.debug('aSbſcsd'.split('(?i)ſ', 2));
System.debug(Pattern.compile('(?i)é').split('aÉbébE'));
Matcher mm = Pattern.compile('(?i)(ab)é').matcher('ABÉ Abé abé');
while (mm.find()) { System.debug(mm.group() + ' ' + mm.group(1) + ' ' + mm.start() + ' ' + mm.end()); }
System.debug(mm.replaceAll('$1'));
System.debug(mm.replaceFirst('<$0>'));
System.debug(Pattern.compile('(?i)aé').matcher('Aébc').lookingAt());
System.debug(Pattern.compile('(?i)aé').matcher('AÉbc').lookingAt());
Matcher h = Pattern.compile('(?i)é+').matcher('éé');
System.debug(h.find() + ' ' + h.hitEnd() + ' ' + h.requireEnd());
Matcher r = Pattern.compile('(?i)(é)\\1').matcher('éé');
System.debug(r.matches() + ' ' + r.hitEnd() + ' ' + r.requireEnd());
Matcher a = Pattern.compile('(?i)(a)\\1—').matcher('aA—x');
System.debug(a.find() + ' ' + a.hitEnd() + ' ' + a.requireEnd());
Matcher w = Pattern.compile('(?i)ab$').matcher('é AB');
System.debug(w.find() + ' ' + w.hitEnd() + ' ' + w.requireEnd());
