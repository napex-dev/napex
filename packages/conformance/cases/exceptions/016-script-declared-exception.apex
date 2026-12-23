class LocalException extends Exception {}
try {
    throw new LocalException('local');
} catch (LocalException e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
    System.debug(e);
}
