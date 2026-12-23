try {
    throw new ListException('made by hand');
} catch (ListException e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage() + ' line ' + e.getLineNumber());
}
try {
    throw new IllegalArgumentException('bad arg');
} catch (Exception e) {
    System.debug(e);
}
