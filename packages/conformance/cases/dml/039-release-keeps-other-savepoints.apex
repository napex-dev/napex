Account a = new Account(Name = 'Rel1');
Savepoint sp1 = Database.setSavepoint();
insert a;
Savepoint sp2 = Database.setSavepoint();
insert new Account(Name = 'Rel2');
Database.releaseSavepoint(sp1);
System.debug('after release: ' + [SELECT COUNT() FROM Account WHERE Name LIKE 'Rel%']);
Database.rollback(sp2);
System.debug('after rollback sp2: ' + [SELECT COUNT() FROM Account WHERE Name LIKE 'Rel%']);
try {
    Database.rollback(sp1);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
