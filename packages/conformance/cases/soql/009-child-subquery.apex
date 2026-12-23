Account a = new Account(Name = 'Acme');
insert a;
insert new List<Contact>{ new Contact(LastName = 'Lovelace', AccountId = a.Id), new Contact(LastName = 'Babbage', AccountId = a.Id) };
Account q = [SELECT Name, (SELECT LastName FROM Contacts ORDER BY LastName) FROM Account];
System.debug(q);
System.debug(q.Contacts);
System.debug(q.Contacts.size());
