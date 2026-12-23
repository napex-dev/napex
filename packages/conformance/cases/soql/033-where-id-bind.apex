insert new List<Account>{ new Account(Name = 'Acme', NumberOfEmployees = 5), new Account(Name = 'beta'), new Account(Name = 'Charlie', NumberOfEmployees = 50) };
Account a = [SELECT Id FROM Account WHERE Name = 'Acme'];
System.debug([SELECT Name FROM Account WHERE Id = :a.Id]);
Set<Id> ids = new Set<Id>{ a.Id };
System.debug([SELECT Name FROM Account WHERE Id IN :ids]);
