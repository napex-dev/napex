insert new List<Account>{ new Account(Name = 'Acme', NumberOfEmployees = 5), new Account(Name = 'beta'), new Account(Name = 'Charlie', NumberOfEmployees = 50) };
System.debug([SELECT Name FROM Account WHERE Name = 'Acme' OR NumberOfEmployees = 50 ORDER BY Name]);
System.debug([SELECT Name FROM Account WHERE (Name = 'Acme' OR Name = 'beta') AND NumberOfEmployees != null]);
System.debug([SELECT Name FROM Account WHERE NOT Name = 'Acme' ORDER BY Name]);
