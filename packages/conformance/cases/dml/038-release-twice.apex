Savepoint sp = Database.setSavepoint();
Database.releaseSavepoint(sp);
try {
    Database.releaseSavepoint(sp);
    System.debug('twice ok');
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
