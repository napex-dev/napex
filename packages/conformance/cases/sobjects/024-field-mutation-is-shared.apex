Account a = new Account(Name = 'x');
Account b = a;
b.Name = 'y';
System.debug(a.Name);
