Contact c = new Contact();
System.debug(c.Account.Owner.Name);
c.Account = new Account();
System.debug(c.Account.Owner.Name);
