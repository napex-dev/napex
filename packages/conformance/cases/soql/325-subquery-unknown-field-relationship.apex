// An unknown relationship in a field path of a child subquery.
List<Account> a = [SELECT Id, (SELECT Nope__r.Name FROM Contacts) FROM Account];
