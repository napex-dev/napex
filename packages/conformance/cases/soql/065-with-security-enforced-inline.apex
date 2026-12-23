insert new Account(Name = 'Se A');
List<Account> a = [SELECT Name FROM Account WHERE Name = 'Se A' WITH SECURITY_ENFORCED];
System.debug(a.size());
