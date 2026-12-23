// A multiline string literal opens with ''' and a line break: text after the quotes on the same line does not compile.
String f = '''x''';
System.debug('f [' + f + ']');
