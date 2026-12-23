insert new List<Account>{ new Account(Name = 'Acme', NumberOfEmployees = 5), new Account(Name = 'beta'), new Account(Name = 'Charlie', NumberOfEmployees = 50) };
System.debug([SELECT Name FROM Account WHERE Name = 'ACME']);
System.debug([SELECT Name FROM Account WHERE Name != 'acme' ORDER BY Name]);
