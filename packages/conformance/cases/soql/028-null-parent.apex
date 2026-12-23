insert new Contact(LastName = 'Babbage');
Contact c = [SELECT LastName, Account.Name FROM Contact];
System.debug(c);
System.debug(c.Account);
