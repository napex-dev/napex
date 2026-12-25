// An unknown field in the ORDER BY of a child subquery.
List<Account> a = [SELECT Id, (SELECT Id FROM Contacts ORDER BY Nonsense__c) FROM Account];
