Account a = new Account(Name = 'Acme');
Contact c = new Contact(LastName = 'Lovelace');
List<SObject> records = new List<SObject>{ a, c };
insert records;
System.debug(a.Id != null);
System.debug(c.Id != null);
