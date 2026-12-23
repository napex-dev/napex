Account a = new Account(Name = 'Acme');
insert a;
insert new Contact(LastName = 'Lovelace', AccountId = a.Id);
Contact c = [SELECT LastName, Account.Name FROM Contact];
System.debug(c);
System.debug(c.Account);
System.debug(c.Account.Name);
