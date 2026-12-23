insert new List<Account>{ new Account(Name = 'Acme', NumberOfEmployees = 5), new Account(Name = 'beta'), new Account(Name = 'Charlie', NumberOfEmployees = 50) };
System.debug([SELECT Name FROM Account WHERE Name LIKE 'a%']);
System.debug([SELECT Name FROM Account WHERE Name LIKE '%E%' ORDER BY Name]);
System.debug([SELECT Name FROM Account WHERE Name LIKE 'b_ta']);
