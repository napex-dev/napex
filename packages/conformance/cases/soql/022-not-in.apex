insert new List<Account>{ new Account(Name = 'Acme', NumberOfEmployees = 5), new Account(Name = 'beta'), new Account(Name = 'Charlie', NumberOfEmployees = 50) };
System.debug([SELECT Name FROM Account WHERE Name NOT IN ('Acme', 'beta')]);
System.debug([SELECT Name FROM Account WHERE Name IN ('acme', 'BETA') ORDER BY Name]);
