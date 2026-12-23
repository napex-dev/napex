Account a = new Account(Name = 'p1');
Account b = new Account(Name = 'p2');
Contact c = new Contact(LastName = 'child');
System.debug(c.putSObject('Account', a));
System.debug(c.putSObject('Account', b) === a);
