Account a = new Account(Name = 'Acme');
insert a;
Database.DeleteResult r = Database.delete(a);
System.debug(r.isSuccess());
System.debug(r.getId() == a.Id);
List<Database.DeleteResult> rs = Database.delete(new List<Account>{ a }, false);
System.debug(rs[0].isSuccess());
System.debug(rs[0].getErrors()[0].getStatusCode());
System.debug(rs[0].getErrors()[0].getMessage());
