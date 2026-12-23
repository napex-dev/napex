insert new Account(Name = 'beta');
Account a = [SELECT Name, NumberOfEmployees, AnnualRevenue FROM Account];
System.debug(a);
System.debug(a.NumberOfEmployees);
