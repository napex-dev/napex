try {
    try {
        throw new Exc_AppException('first');
    } catch (Exc_AppException e) {
        System.debug('rethrowing');
        throw e;
    }
} catch (Exception e) {
    System.debug(e.getMessage() + ' at ' + e.getLineNumber());
}
