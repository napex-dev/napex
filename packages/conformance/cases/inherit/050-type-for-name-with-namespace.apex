// Type.forName(namespace, name): a class of the org, a system type, and what is not found (dlrs asks for npsp's Callable_API).
System.debug('null ns class ' + Type.forName(null, 'Sb_OuterCalls'));
System.debug('empty ns class ' + Type.forName('', 'Sb_OuterCalls'));
System.debug('c ns class ' + Type.forName('c', 'Sb_OuterCalls'));
System.debug('inner ' + Type.forName(null, 'Sb_OuterCalls.Field'));
System.debug('system ' + Type.forName('System', 'String'));
System.debug('schema ' + Type.forName('Schema', 'Account'));
System.debug('missing ns ' + Type.forName('npsp', 'Callable_API'));
System.debug('missing class ' + Type.forName(null, 'Sb_NoSuchClass'));
System.debug('wrong ns ' + Type.forName('zzz', 'Sb_OuterCalls'));
try {
    System.debug('null name ' + Type.forName(null, null));
} catch (Exception e) {
    System.debug('null name: ' + e.getTypeName() + ': ' + e.getMessage());
}
try {
    System.debug('null name, c ' + Type.forName('c', null));
} catch (Exception e) {
    System.debug('null name, c: ' + e.getTypeName() + ': ' + e.getMessage());
}
System.debug('single arg ' + Type.forName('Sb_OuterCalls'));
try {
    System.debug('single arg null ' + Type.forName(null));
} catch (Exception e) {
    System.debug('single arg null: ' + e.getTypeName() + ': ' + e.getMessage());
}
