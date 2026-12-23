// A filter on '' matches blank text, null included; != '' and a null bind behave the same way.
insert new List<Account>{ new Account(Name = 'Empty Site'), new Account(Name = 'Has Site', Site = 'x') };
String none = '';
String nul = null;
System.debug([SELECT COUNT() FROM Account WHERE Name LIKE '%Site' AND Site = '']);
System.debug([SELECT COUNT() FROM Account WHERE Name LIKE '%Site' AND Site = :none]);
System.debug([SELECT COUNT() FROM Account WHERE Name LIKE '%Site' AND Site = :nul]);
System.debug([SELECT COUNT() FROM Account WHERE Name LIKE '%Site' AND Site = null]);
System.debug([SELECT COUNT() FROM Account WHERE Name LIKE '%Site' AND Site != '']);
System.debug([SELECT COUNT() FROM Account WHERE Name LIKE '%Site' AND Site != :none]);
System.debug([SELECT COUNT() FROM Account WHERE Name LIKE '%Site' AND Site != null]);
System.debug([SELECT COUNT() FROM Account WHERE Name LIKE '%Site' AND Site IN ('')]);
System.debug([SELECT COUNT() FROM Account WHERE Name LIKE '%Site' AND Site IN :new List<String>{ '' }]);
System.debug([SELECT COUNT() FROM Account WHERE Name LIKE '%Site' AND Site NOT IN ('x')]);
System.debug([SELECT COUNT() FROM Account WHERE Name = '' AND Site = '']);
