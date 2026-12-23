SObject s = new Account(Name = 'x');
System.debug(s instanceof Account);
System.debug(s instanceof Contact);
Account a = (Account) s;
System.debug(a.Name);
Object o = a;
System.debug(o instanceof SObject);
Contact c = (Contact) s;
