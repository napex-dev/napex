Savepoint sp = Database.setSavepoint();
Database.releaseSavepoint(sp);
try {
    Database.rollback(sp);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
