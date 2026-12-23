Account a = new Account(Name = 'x');
Account b = new Account(Name = 'x');
Account c = new Account(Name = 'X');
System.debug(a == b);
System.debug(a == c);
System.debug(a === b);
System.debug(a.equals(b));
b.Description = 'd';
System.debug(a == b);
