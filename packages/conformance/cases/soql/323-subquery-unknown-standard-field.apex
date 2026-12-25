// An unknown standard field selected by a child subquery.
List<Account> a = [SELECT Id, (SELECT Nonsense FROM Contacts) FROM Account];
