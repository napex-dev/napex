insert new List<Account>{ new Account(Name = 'Acme', NumberOfEmployees = 5), new Account(Name = 'beta'), new Account(Name = 'Charlie', NumberOfEmployees = 50) };
System.debug([SELECT Name FROM Account WHERE NumberOfEmployees = null]);
System.debug([SELECT Name FROM Account WHERE NumberOfEmployees != null ORDER BY Name]);
