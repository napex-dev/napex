insert new Account(Name = 'Acme');
Account q = [SELECT Name, (SELECT LastName FROM Contacts) FROM Account];
System.debug(q.Contacts);
System.debug(q.Contacts.isEmpty());
