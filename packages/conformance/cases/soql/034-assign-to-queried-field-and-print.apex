insert new Account(Name = 'Acme');
Account a = [SELECT Name FROM Account];
a.NumberOfEmployees = 3;
System.debug(a);
