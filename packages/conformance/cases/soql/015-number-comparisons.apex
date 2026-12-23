insert new List<Account>{ new Account(Name = 'Acme', NumberOfEmployees = 5), new Account(Name = 'beta'), new Account(Name = 'Charlie', NumberOfEmployees = 50) };
System.debug([SELECT Name FROM Account WHERE NumberOfEmployees > 5]);
System.debug([SELECT Name FROM Account WHERE NumberOfEmployees <= 5]);
System.debug([SELECT Name FROM Account WHERE NumberOfEmployees < 100 ORDER BY NumberOfEmployees DESC]);
