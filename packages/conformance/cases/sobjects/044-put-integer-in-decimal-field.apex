Account a = new Account();
a.put('AnnualRevenue', 5);
System.debug(a);
System.debug(a.get('AnnualRevenue') instanceof Integer);
System.debug(a.AnnualRevenue);
