Account a = new Account(Name = 'Acme');
System.debug(a.Id);
insert a;
System.debug(a);
System.debug(a.Id);
System.debug(String.valueOf(a.Id).length());
