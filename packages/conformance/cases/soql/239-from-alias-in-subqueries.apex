// An alias in FROM with child subqueries and semi-joins: in the subquery's FROM, in its own alias, and the outer alias seen from inside.
Account acc = new Account(Name = 'Sb_als acc');
insert acc;
insert new List<Contact>{
    new Contact(LastName = 'Sb_als b', AccountId = acc.Id),
    new Contact(LastName = 'Sb_als a', AccountId = acc.Id)
};
void show(Account a) {
    List<String> names = new List<String>();
    for (Contact c : a.Contacts) names.add(c.LastName);
    System.debug(a.Name + ' ' + names);
}
show([SELECT a.Name, (SELECT c.LastName FROM a.Contacts c ORDER BY c.LastName) FROM Account a WHERE a.Name = 'Sb_als acc']);
show([SELECT a.Name, (SELECT LastName FROM Contacts c WHERE c.LastName != null ORDER BY LastName DESC) FROM Account a WHERE a.Name = 'Sb_als acc']);
show([SELECT Name, (SELECT y.LastName FROM Contacts y WHERE y.Account.Name = 'Sb_als acc' ORDER BY y.LastName) FROM Account x WHERE Name = 'Sb_als acc']);
System.debug([SELECT a.Name FROM Account a WHERE a.Id IN (SELECT c.AccountId FROM Contact c WHERE c.LastName = 'Sb_als a')].size());
System.debug([SELECT Name FROM Account WHERE Id IN (SELECT a.AccountId FROM Contact a WHERE a.LastName = 'Sb_als a')].size());
for (String q : new List<String>{
    'SELECT a.Name, (SELECT c.LastName FROM a.Contacts c ORDER BY c.LastName) FROM Account a WHERE a.Name = \'Sb_als acc\'',
    'SELECT Name, (SELECT x.LastName FROM Contacts x) FROM Account x',
    'SELECT Name, (SELECT LastName FROM b.Contacts) FROM Account a',
    'SELECT Name, (SELECT a.LastName FROM a.Contacts) FROM Account a',
    'SELECT Name, (SELECT d.LastName FROM a.Contacts c) FROM Account a',
    'SELECT Name, (SELECT c.LastName FROM Contacts c WHERE a.Name = \'x\') FROM Account a',
    'SELECT Name FROM Account a WHERE a.Id IN (SELECT c.AccountId FROM Contact c WHERE a.Name = \'x\')',
    'SELECT Name FROM Account a WHERE Id IN (SELECT AccountId FROM a.Contacts)'
}) {
    try {
        List<SObject> found = Database.query(q);
        System.debug(found.size());
    } catch (Exception e) {
        System.debug(e.getTypeName() + ': ' + e.getMessage());
    }
}
