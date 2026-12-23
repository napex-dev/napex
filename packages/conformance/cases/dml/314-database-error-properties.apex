// A Database.Error reads message, fields and statusCode as fields, as getMessage(), getFields() and getStatusCode() do.
Database.SaveResult real = Database.insert(new Account(), false);
Database.Error e = real.errors[0];
System.debug('message ' + e.message);
System.debug('same message ' + (e.message == e.getMessage()));
System.debug('fields ' + e.fields);
System.debug('statusCode ' + e.statusCode);
System.debug('same code ' + (e.statusCode == e.getStatusCode()));
System.debug('chained ' + real.errors[0].message);
Account made = new Account(Name = 'Error Properties');
insert made;
delete made;
Database.DeleteResult[] gone = Database.delete(new List<Account>{ made }, false);
System.debug('deleted again ' + gone[0].success + ' ' + gone[0].errors[0].statusCode);
