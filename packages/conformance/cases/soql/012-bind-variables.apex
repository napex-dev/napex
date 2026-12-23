insert new List<Account>{ new Account(Name = 'Acme', NumberOfEmployees = 5), new Account(Name = 'beta'), new Account(Name = 'Charlie', NumberOfEmployees = 50) };
List<String> names = new List<String>{ 'Acme', 'Nope', 'Charlie' };
System.debug([SELECT Name FROM Account WHERE Name IN :names ORDER BY Name]);
String one = 'beta';
System.debug([SELECT Name FROM Account WHERE Name = :one]);
Integer min = 10;
System.debug([SELECT Name FROM Account WHERE NumberOfEmployees >= :min]);
