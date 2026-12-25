Account a = new Account(Name = '001000000000001', NumberOfEmployees = 2, AnnualRevenue = 3);
Id i = a.Name;
String s = a.OwnerId;
Long l = a.NumberOfEmployees;
Decimal m = a.NumberOfEmployees;
Double d = a.AnnualRevenue;
Datetime t = a.LastActivityDate;
System.debug(i + ' ' + s + ' ' + l + ' ' + m + ' ' + d + ' ' + t);
