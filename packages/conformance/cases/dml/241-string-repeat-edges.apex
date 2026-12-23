Integer nothing = null;
try {
    System.debug('null: ' + 'a'.repeat(nothing));
} catch (Exception e) {
    System.debug('null threw ' + e.getTypeName());
    System.debug('null message ' + e.getMessage());
}
try {
    System.debug('negative: ' + 'a'.repeat(-1));
} catch (Exception e) {
    System.debug('negative threw ' + e.getTypeName());
    System.debug('negative message ' + e.getMessage());
}
System.debug('zero: [' + 'a'.repeat(0) + ']');
System.debug('empty receiver: [' + ''.repeat(5) + ']');
System.debug('three: ' + 'ab'.repeat(3));
