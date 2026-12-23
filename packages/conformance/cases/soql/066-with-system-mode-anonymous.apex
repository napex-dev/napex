insert new Account(Name = 'Sm A');
List<Account> a = [SELECT Name FROM Account WHERE Name = 'Sm A' WITH SYSTEM_MODE];
System.debug(a.size());
