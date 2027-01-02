Savepoint sp = Database.setSavepoint();
Account parent = new Account(Name = 'Sb345 parent');
insert parent;
System.debug('child rows ' + ([SELECT (SELECT Id FROM Contacts) FROM Account WHERE Id = :parent.Id].Contacts ?? new List<Contact>{ new Contact() }).size());
Account withChildren = [SELECT (SELECT Id FROM Contacts) FROM Account WHERE Id = :parent.Id];
System.debug('child rows held ' + (withChildren.Contacts ?? new List<Contact>{ new Contact() }).size());
Database.rollback(sp);
