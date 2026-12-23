try {
    System.debug('before');
    throw new Exc_AppException('boom');
} catch (Exc_AppException e) {
    System.debug(e.getMessage());
    System.debug(e.getTypeName());
    System.debug(e.getLineNumber());
}
System.debug('after');
