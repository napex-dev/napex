insert new Account(Name = 'Acme', NumberOfEmployees = 5, AnnualRevenue = 7);
Account a = [SELECT NumberOfEmployees, AnnualRevenue FROM Account];
System.debug(a.NumberOfEmployees + 1);
System.debug(a.AnnualRevenue * 2);
System.debug(a);
