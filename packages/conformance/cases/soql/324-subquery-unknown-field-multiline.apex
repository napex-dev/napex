// An unknown field selected by a child subquery of a query written over several lines.
List<Account> a = [
    SELECT Id,
        (SELECT Id, Nonsense__c FROM Contacts)
    FROM Account
];
