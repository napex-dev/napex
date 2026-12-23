Account a = new Account(Name = 'Acme');
insert a;
insert new List<Contact>{ new Contact(LastName = 'Lovelace', AccountId = a.Id), new Contact(LastName = 'Babbage') };
System.debug([SELECT LastName FROM Contact WHERE Account.Name = 'Acme']);
System.debug([SELECT LastName FROM Contact WHERE AccountId = null]);
