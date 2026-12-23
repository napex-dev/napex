Integer recurse(Integer n) {
    return recurse(n + 1);
}
try {
    recurse(0);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
System.debug('after');
