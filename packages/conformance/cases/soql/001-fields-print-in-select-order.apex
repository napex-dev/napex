insert new List<Account>{ new Account(Name = 'Acme', NumberOfEmployees = 5), new Account(Name = 'beta'), new Account(Name = 'Charlie', NumberOfEmployees = 50) };
System.debug([SELECT Name, Id FROM Account WHERE Name = 'Acme']);
System.debug([SELECT Id, Name FROM Account WHERE Name = 'Acme']);
System.debug([SELECT NumberOfEmployees, Name FROM Account WHERE Name = 'Acme']);
