Savepoint sp = Database.setSavepoint();
insert new Account(Name = 'Acme');
System.debug([SELECT count() FROM Account]);
Database.rollback(sp);
System.debug([SELECT count() FROM Account]);
