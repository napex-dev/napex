// case insensitive non ascii backrefs: say what the case shows, then show each value with System.debug, one per line.
void m(String p, String s) { System.debug(p + ' ~ ' + s + ' ' + Pattern.matches(p, s)); }
m('(?i)(a)\\1', 'aA');
m('(?i)(a)\\1', 'Aa');
m('(?i)(a)\\1', 'ab');
m('(?i)(é)\\1', 'éé');
m('(?i)(é)\\1', 'ÉÉ');
m('(?i)(.)\\1', 'éé');
m('(?i)(.)\\1', 'sſ');
m('(?i)(.)\\1', 'ſS');
m('(?i)(.)\\1', 'ſſ');
m('(?i)(.)\\1', 'kK');
m('(?i)(.)\\1', 'KK');
m('(?i)(.)\\1', 'iİ');
m('(?i)(.)\\1', 'ıI');
m('(?i)(.)\\1', 'aA');
m('(?i)(ab)é\\1', 'abéAB');
m('(?i)(ab)é\\1', 'abÉab');
m('(?i)(?<n>.+) \\k<n>', 'aé Aé');
m('(?i)(?<n>.+) \\k<n>', 'σ σ');
m('(?i)(?<n>.+) \\k<n>', '“a” “A”');
m('(.)(?i)\\1', 'aA');
m('(.)(?i)\\1', 'éé');
m('(.)(?i:\\1)', 'aA');
m('(.)(?i:\\1)', 'kK');
m('(.)(?i:\\1)', 'kK');
m('(?i)(.)(?-i)\\1', 'aA');
m('(?i)(.)(?-i)\\1', 'éé');
