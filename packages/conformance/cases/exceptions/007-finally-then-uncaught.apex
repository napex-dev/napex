try {
    throw new Exc_AppException('escapes');
} finally {
    System.debug('finally runs');
}
