Contact c = new Contact(LastName = 'L');
System.debug(c.Account);
c.Account = new Account(Name = 'Parent');
System.debug(c.Account.Name);
System.debug(c);
