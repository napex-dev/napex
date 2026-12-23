try {
    throw new Exc_AppException('as Exception');
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
    throw new Exc_LeafException('leaf');
} catch (Exc_ChildException e) {
    System.debug('child caught ' + e.getTypeName());
}
