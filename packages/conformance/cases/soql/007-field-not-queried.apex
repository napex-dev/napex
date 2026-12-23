insert new List<Account>{ new Account(Name = 'Acme', NumberOfEmployees = 5), new Account(Name = 'beta'), new Account(Name = 'Charlie', NumberOfEmployees = 50) };
Account a = [SELECT Name FROM Account WHERE Name = 'Acme'];
System.debug(a.NumberOfEmployees);
