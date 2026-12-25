// An unknown field of a parent record selected by a child subquery.
List<Account> a = [SELECT Id, (SELECT Account.Nonsense__c FROM Contacts) FROM Account];
