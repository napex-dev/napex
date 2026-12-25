// A child subquery naming an unknown custom relationship.
List<Account> a = [SELECT Id, (SELECT Id FROM Nonsense__r) FROM Account];
