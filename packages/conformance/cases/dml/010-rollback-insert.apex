Savepoint sp = Database.setSavepoint();
Account a = new Account(Name = 'Acme');
insert a;
Database.rollback(sp);
System.debug(a.Id != null);
update a;
