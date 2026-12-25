// Child subqueries the org accepts, so that the checker refuses none of them.
Account a = new Account(Name = 'Parent');
insert a;
insert new Contact(LastName = 'Child', AccountId = a.Id);
for (Account x : [SELECT Id, (SELECT LastName, Account.Name, Owner.Name FROM Contacts), (SELECT Id FROM Cases), (SELECT Id FROM Opportunities), (SELECT Id FROM Tasks), (SELECT Id FROM Events), (SELECT Id FROM ActivityHistories), (SELECT Id FROM Attachments), (SELECT Id FROM Histories) FROM Account WHERE Id = :a.Id]) {
    System.debug(x.Contacts.size() + ' ' + x.Contacts[0].Account.Name);
    System.debug(x.Cases.size() + x.Opportunities.size() + x.Tasks.size() + x.Events.size() + x.Attachments.size());
}
