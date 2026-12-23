// Matching with a repeated capture group that has an optional or alternative part, without reading that group.
Pattern p = Pattern.compile('(?i)^\\s*[a-z_][a-z0-9_]*\\s*(=|!=|<=|>=|<|>|like)\\s*(\'[^\']*\'|-?\\d+(\\.\\d+)?|true|null)(\\s+(and|or)\\s+[a-z_][a-z0-9_]*\\s*(=|!=)\\s*(\'[^\']*\'|-?\\d+(\\.\\d+)?|true))*\\s*$');
for (String s : new List<String>{ 'Name = \'a\'', 'Amount >= -1.5 AND x != true', 'a = 1 or b = \'x\' and c != 2.25', 'Name LIKE \'%a%\'', 'a = 1; DELETE', 'a = 1 or', '' }) {
    System.debug(p.matcher(s).matches() + ' ' + Pattern.matches(p.pattern(), s));
}
System.debug('aXbYab1'.replaceAll('(a|X|b)+', '-'));
System.debug('a1,a,a2;'.split('(,(a|b))+'));
Matcher m = Pattern.compile('(a(\\d)?)+;').matcher('a1a; a2;');
while (m.find()) {
    System.debug(m.group() + ' ' + m.start() + ' ' + m.groupCount());
}
