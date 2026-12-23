try {
    System.debug('try ok');
} finally {
    System.debug('finally 1');
}
try {
    throw new Exc_AppException('x');
} catch (Exception e) {
    System.debug('caught');
} finally {
    System.debug('finally 2');
}
try {
    try {
        throw new Exc_AppException('y');
    } finally {
        System.debug('finally 3');
    }
} catch (Exception e) {
    System.debug('outer caught ' + e.getMessage());
}
