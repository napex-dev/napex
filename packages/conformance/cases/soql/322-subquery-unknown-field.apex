// An unknown custom field selected by a child subquery.
List<Account> a = [SELECT Id, (SELECT Id, Nonsense__c FROM Contacts) FROM Account];
