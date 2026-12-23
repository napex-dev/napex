Savepoint sp = Database.setSavepoint();
Database.releaseSavepoint(sp);
System.debug('released');
