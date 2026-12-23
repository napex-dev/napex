insert new List<Account>{ new Account(Name = 'Acme', NumberOfEmployees = 5), new Account(Name = 'beta'), new Account(Name = 'Charlie', NumberOfEmployees = 50) };
List<SObject> xs = [SELECT Name FROM Account ORDER BY Name];
System.debug(xs);
System.debug(xs[0] instanceof Account);
