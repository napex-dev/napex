// Which savepoint calls count as a DML statement: setSavepoint, rollback, releaseSavepoint.
List<String> out = new List<String>();
Integer d0 = Limits.getDmlStatements();
Integer r0 = Limits.getDmlRows();
Savepoint sp = Database.setSavepoint();
out.add('after setSavepoint ' + (Limits.getDmlStatements() - d0) + ' rows ' + (Limits.getDmlRows() - r0));
Savepoint sp2 = Database.setSavepoint();
out.add('after second setSavepoint ' + (Limits.getDmlStatements() - d0));
insert new Account(Name = 'sp1');
out.add('after insert ' + (Limits.getDmlStatements() - d0));
Database.rollback(sp2);
out.add('after rollback ' + (Limits.getDmlStatements() - d0) + ' rows ' + (Limits.getDmlRows() - r0));
Savepoint sp3 = Database.setSavepoint();
Database.releaseSavepoint(sp3);
out.add('after releaseSavepoint ' + (Limits.getDmlStatements() - d0) + ' rows ' + (Limits.getDmlRows() - r0));
for (String s : out) System.debug(s);
