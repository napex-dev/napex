List<String> inputs = new List<String>{
    'plain', 'it\'s', 'say "hi"', 'back\\slash', 'a/b', 'line1\nline2', 'tab\there', 'cr\rlf', 'bs\b ff\f', '</script>', 'caf\u00e9', '\u2028', '<>&', 'a=b;c', '', ' '
};
for (String s : inputs) {
    System.debug('[' + s.escapeEcmaScript() + ']');
}
String nothing;
try {
    System.debug(nothing.escapeEcmaScript());
} catch (Exception e) {
    System.debug(e.getTypeName());
}
