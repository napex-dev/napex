// case insensitive properties: say what the case shows, then show each value with System.debug, one per line.
void m(String p) { String out = ''; for (String s : new List<String>{'a', 'A', 'é', 'É', 'ǅ', 'ª', 'ⓐ', 'Ⓐ', '1', 'ſ', 'K', 'ß', '中'}) { if (Pattern.matches(p, s)) { out += '<' + s + '>'; } } System.debug(p + ' ' + out); }
m('(?i)\\p{Lower}');
m('(?i)\\p{Upper}');
m('(?i)\\p{Alpha}');
m('(?i)\\p{Lu}');
m('(?i)\\p{Ll}');
m('(?i)\\p{Lt}');
m('(?i)\\p{L}');
m('(?i)\\P{Lu}');
m('(?i)\\p{javaLowerCase}');
m('(?i)\\p{javaUpperCase}');
m('(?i)\\p{IsLowercase}');
m('(?i)\\p{IsUppercase}');
m('(?i)[\\p{Lu}]');
m('(?i)[^\\p{Lu}]');
m('(?i)[^\\p{Lower}]');
m('(?i)\\w');
m('(?i)\\W');
m('(?iu)\\p{Lower}');
m('(?iu)\\p{Lu}');
