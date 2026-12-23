try {
    throw new Exc_AppException('first');
} catch (Exc_AppException e) {
    System.debug('caught ' + e.getMessage());
    throw new Exc_ChildException('second');
} finally {
    System.debug('finally');
}
