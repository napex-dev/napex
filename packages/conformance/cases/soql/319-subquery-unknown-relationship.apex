// A child subquery naming no relationship of the outer object is a compile error.
List<Account> a = [SELECT Id, (SELECT Id FROM Nonsense) FROM Account];
