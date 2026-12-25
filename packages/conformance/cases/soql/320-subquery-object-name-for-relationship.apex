// A child subquery naming the child object in place of the relationship.
List<Account> a = [SELECT Id, (SELECT Id FROM Contact) FROM Account];
