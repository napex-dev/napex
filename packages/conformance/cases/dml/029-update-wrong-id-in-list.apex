Account a = new Account(Name = 'Acme');
insert a;
Contact c = new Contact(LastName = 'L');
insert c;
Account wrong = new Account(Id = c.Id, Name = 'x');
update wrong;
