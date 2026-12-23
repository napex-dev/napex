Account a = new Account(Name = 'Acme');
insert a;
a.Name = 'Beta';
List<Database.SaveResult> rs = Database.update(new List<Account>{ a, new Account(Name = 'NoId') }, false);
System.debug(rs[0].isSuccess());
System.debug(rs[1].isSuccess());
System.debug(rs[1].getErrors()[0].getStatusCode());
System.debug(rs[1].getErrors()[0].getMessage());
