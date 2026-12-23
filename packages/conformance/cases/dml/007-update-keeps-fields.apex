Account a = new Account(Name = 'Acme');
insert a;
a.Name = 'Beta';
update a;
System.debug(a);
