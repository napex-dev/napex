try {
    try {
        throw new Exc_AppException('from try');
    } finally {
        throw new Exc_ChildException('from finally');
    }
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
