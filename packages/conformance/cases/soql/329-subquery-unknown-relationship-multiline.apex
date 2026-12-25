// An unknown relationship in a child subquery of a query written over several lines.
List<Account> a = [
    SELECT Id, (SELECT Id FROM Nonsense)
    FROM Account
];
