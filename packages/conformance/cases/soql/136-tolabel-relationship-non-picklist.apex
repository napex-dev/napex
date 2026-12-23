Account a = new Account(Name = 'Lbl Np');
insert a;
Contact c = new Contact(LastName = 'Lbl Np', AccountId = a.Id);
insert c;
List<Contact> r = Database.query('SELECT toLabel(Account.Name) FROM Contact WHERE Id = \'' + c.Id + '\'');
System.debug('non-picklist relationship ' + r[0].Account.Name);
