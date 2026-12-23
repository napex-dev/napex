String fallback() {
    System.debug('fallback evaluated');
    return 'fb';
}
String left(String v) {
    System.debug('left evaluated');
    return v;
}
System.debug(left('L') ?? fallback());
System.debug(left(null) ?? fallback());
