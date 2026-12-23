Account p = new Account(Name = 'Sj P');
insert p;
insert new List<Contact>{ new Contact(LastName = 'Sj1', AccountId = p.Id), new Contact(LastName = 'Sj2') };
List<Account> a = [SELECT Name FROM Account WHERE Id IN (SELECT AccountId FROM Contact WHERE LastName LIKE 'Sj%') WITH USER_MODE];
System.debug('in ' + a.size() + ' ' + a[0].Name);
List<Account> b = [SELECT Name FROM Account WHERE Name = 'Sj P' AND Id NOT IN (SELECT AccountId FROM Contact WHERE LastName = 'Sj2') WITH USER_MODE];
System.debug('notin ' + b.size());
