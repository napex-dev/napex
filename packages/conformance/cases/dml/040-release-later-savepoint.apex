Savepoint sp1 = Database.setSavepoint();
Savepoint sp2 = Database.setSavepoint();
Database.releaseSavepoint(sp1);
try {
    Database.rollback(sp2);
    System.debug('sp2 rolled back');
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
