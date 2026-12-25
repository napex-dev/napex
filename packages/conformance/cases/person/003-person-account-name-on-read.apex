// variant: person-accounts
// Name of a person account: what the insert's triggers see, what the record in memory holds, and what queries, filters and relationships read after it.
Per_Trace.enabled = true;
List<Account> people = new List<Account>{ new Account(FirstName = 'Pia', LastName = 'Person'), new Account(LastName = 'Solo') };
insert people;
Per_Trace.enabled = false;
System.debug('memory ' + people[0].Name + ' ' + people[1].Name);
for (Account a : [SELECT Name, FirstName, LastName FROM Account WHERE Id IN :people ORDER BY LastName]) System.debug('query ' + a.Name);
System.debug('where ' + [SELECT COUNT() FROM Account WHERE Id IN :people AND Name = 'Pia Person']);
System.debug('like ' + [SELECT COUNT() FROM Account WHERE Id IN :people AND Name LIKE '%solo']);
System.debug('order ' + [SELECT Name FROM Account WHERE Id IN :people ORDER BY Name DESC][0].Name);
Contact c = [SELECT Name, Account.Name FROM Contact WHERE AccountId = :people[0].Id];
System.debug('contact ' + c.Name + ' / ' + c.Account.Name);
