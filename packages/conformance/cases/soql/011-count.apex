insert new List<Account>{ new Account(Name = 'Acme', NumberOfEmployees = 5), new Account(Name = 'beta'), new Account(Name = 'Charlie', NumberOfEmployees = 50) };
System.debug([SELECT count() FROM Account]);
Integer n = [SELECT COUNT() FROM Account WHERE NumberOfEmployees > 1];
System.debug(n);
