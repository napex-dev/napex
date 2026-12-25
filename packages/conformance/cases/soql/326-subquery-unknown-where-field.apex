// An unknown field in the WHERE of a child subquery.
List<Account> a = [SELECT Id, (SELECT Id FROM Contacts WHERE Nonsense__c = 'x') FROM Account];
