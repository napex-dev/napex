// String.format follows Java MessageFormat quoting: '' is one quote, text inside single quotes is literal.
List<Object> x = new List<Object>{ 'X' };
System.debug('doubled alone [' + String.format('\'\'', x) + ']');
System.debug('apostrophe [' + String.format('It\'\'s {0}', x) + ']');
System.debug('wrapped [' + String.format('a = \'\'{0}\'\'', x) + ']');
System.debug('quoted brace [' + String.format('\'{0}\'', x) + ']');
System.debug('quoted then open [' + String.format('\'{0}\' {0}', x) + ']');
System.debug('quote mid text [' + String.format('a\'b {0}', x) + ']');
System.debug('lone trailing [' + String.format('{0}\'', x) + ']');
System.debug('lone leading [' + String.format('\'{0} and {0}', x) + ']');
System.debug('null element [' + String.format('v={0}\'\'', new List<Object>{ null }) + ']');
System.debug('missing index [' + String.format('\'\'{1}\'\'', x) + ']');
System.debug('quoted text [' + String.format('\'abc\' {0}', x) + ']');
System.debug('quote before text [' + String.format('\'a{0}\' {0}', x) + ']');
System.debug('quoted with doubled [' + String.format('\'{0}\'\'{0}\' {0}', x) + ']');
System.debug('quoted brace unmatched [' + String.format('x \'{0}', x) + ']');
try {
    System.debug('null list [' + String.format('\'\'{0}', null) + ']');
} catch (Exception e) {
    System.debug('null list threw ' + e.getTypeName() + ' ' + e.getMessage());
}
