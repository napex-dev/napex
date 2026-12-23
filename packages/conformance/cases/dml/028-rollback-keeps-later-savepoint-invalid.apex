Savepoint sp1 = Database.setSavepoint();
Account a = new Account(Name = 'A');
insert a;
Savepoint sp2 = Database.setSavepoint();
Database.rollback(sp1);
Database.rollback(sp2);
