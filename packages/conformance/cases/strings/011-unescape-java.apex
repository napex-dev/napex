// String.unescapeJava: Java escapes, unicode, octal, unknown escapes, null.
String none;
System.debug('[' + 'a\\nb'.unescapeJava() + ']');
System.debug('[' + 'a\\tb\\\\c'.unescapeJava() + ']');
System.debug('[' + 'q\\\'x\\"y'.unescapeJava() + ']');
System.debug('[' + '\\u0041\\u00e6'.unescapeJava() + ']');
System.debug('[' + '\\101\\60'.unescapeJava() + ']');
System.debug('[' + '\\q'.unescapeJava() + ']');
System.debug('[' + 'end\\'.unescapeJava() + ']');
System.debug('[' + '\\r\\f\\b'.unescapeJava().length() + ']');
System.debug('[' + ''.unescapeJava() + ']');
System.debug(none?.unescapeJava() == null);
try {
  System.debug(none.unescapeJava());
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
