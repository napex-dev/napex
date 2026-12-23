// A lookup and an Id written with 15 characters: what the record holds in memory and what the org stores and matches.
Account a = new Account(Name = 'short');
insert a;
String short15 = String.valueOf(a.Id).substring(0, 15);
Contact c = new Contact(LastName = 'short', AccountId = short15);
insert c;
System.debug('in memory ' + String.valueOf(c.AccountId).length() + ' equal ' + (c.AccountId == a.Id));
Contact back = [SELECT AccountId FROM Contact WHERE Id = :c.Id];
System.debug('stored ' + String.valueOf(back.AccountId).length() + ' equal ' + (back.AccountId == a.Id));
System.debug('map ' + new Map<Id, Account>{ a.Id => a }.containsKey(back.AccountId));
System.debug('string equal ' + (String.valueOf(back.AccountId) == String.valueOf(a.Id)));
System.debug('where ' + [SELECT COUNT() FROM Contact WHERE AccountId = :short15]);
Account u = new Account(Id = short15, Name = 'renamed');
update u;
System.debug('updated by short id ' + [SELECT Name FROM Account WHERE Id = :a.Id].Name + ' ' + String.valueOf(u.Id).length());
delete new Account(Id = short15);
System.debug('deleted by short id ' + [SELECT COUNT() FROM Account WHERE Id = :a.Id]);
