// Multiline string literals ('''...''') and String.template (dlrs builds a trigger and a test class from them).
String a = '''
hello
world''';
System.debug('a [' + a + '] ' + a.length());

String b = '''
    indented
      more
    back''';
System.debug('b [' + b + ']');

String c = '''
    closing on its own line
    ''';
System.debug('c [' + c + ']');

String d = '''
  has 'single' and "double" quotes and \n escape and \' escape
  tab\there
''';
System.debug('d [' + d + ']');

String e = '''
  ${name} is ${count} and $${literal}
  ''';
System.debug('e [' + e + ']');

String g = '''
''';
System.debug('g [' + g + '] ' + g.length());

System.debug('h [' + '''
  one
  two
  '''.toUpperCase() + ']');

String t = '''
Hello ${name}, you have ${count} items. ${missing} stays.
''';
String filled(String text, Map<String, String> values) {
    try {
        return '[' + text.template(values) + ']';
    } catch (Exception ex) {
        return ex.getTypeName() + ': ' + ex.getMessage();
    }
}
System.debug('template missing ' + filled(t, new Map<String, String>{ 'name' => 'Ada', 'count' => '3' }));
System.debug('template all ' + filled(t, new Map<String, String>{ 'name' => 'Ada', 'count' => '3', 'missing' => 'M' }));
System.debug('template null map ' + filled(t, null));
System.debug('template empty map ' + filled('a ${x} b', new Map<String, String>()));
System.debug('template no placeholders ' + filled('plain', new Map<String, String>()));
System.debug('template repeated ' + filled('${x}${x}-${x}', new Map<String, String>{ 'x' => '1' }));
System.debug('template null value ' + filled('v=${v}', new Map<String, String>{ 'v' => null }));
System.debug('template dollar ' + filled('cost $${x} and $x and ${ x }', new Map<String, String>{ 'x' => '1', ' x ' => 'sp' }));
System.debug('template unclosed ' + filled('a ${x', new Map<String, String>{ 'x' => '1' }));
System.debug('template empty key ' + filled('a ${} b', new Map<String, String>{ '' => 'E' }));
System.debug('template case ' + filled('${X}', new Map<String, String>{ 'x' => 'lower' }));
System.debug('template value with placeholder ' + filled('${a}', new Map<String, String>{ 'a' => '${b}', 'b' => 'B' }));
System.debug('template dotted ' + filled('${a.b}', new Map<String, String>{ 'a.b' => 'D' }));
Map<String, Object> mixed = new Map<String, Object>{ 'n' => 5, 'b' => true, 'd' => Date.newInstance(2024, 1, 2) };
try {
    System.debug('template objects [' + 'n=${n} b=${b} d=${d}'.template(mixed) + ']');
} catch (Exception ex) {
    System.debug('template objects: ' + ex.getTypeName() + ': ' + ex.getMessage());
}
