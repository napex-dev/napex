Account a = new Account(Name = 'Acme');
insert a;
insert new Contact(LastName = 'Lovelace', AccountId = a.Id);
Contact c = [SELECT Account.Name FROM Contact];
System.debug(c.Account.NumberOfEmployees);
