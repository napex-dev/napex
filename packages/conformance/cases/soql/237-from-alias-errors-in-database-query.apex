// What Database.query raises for a wrong or misused alias in FROM.
insert new Account(Name = 'Sb_alerr');
for (String q : new List<String>{
    'SELECT b.Name FROM Account a',
    'SELECT Id FROM Account a WHERE b.Name = \'x\'',
    'SELECT Id FROM Account a ORDER BY b.Name',
    'SELECT COUNT(b.Id) FROM Account a',
    'SELECT Name FROM Account a GROUP BY b.Name',
    'SELECT a.Nope__c FROM Account a',
    'SELECT Nope__c FROM Account a',
    'SELECT a.Owner.Nope__c FROM Account a',
    'SELECT a.Nope__r.Name FROM Account a',
    'SELECT a.Name, Name FROM Account a',
    'SELECT a.Name, Account.Name FROM Account a',
    'SELECT a.a.Name FROM Account a',
    'SELECT a FROM Account a',
    'SELECT Name, Name FROM Account',
    'SELECT Id, name, NAME FROM Account',
    'SELECT Id, Id FROM Account',
    'SELECT LastName, Account.Name, Account.Id, account.name FROM Contact',
    'SELECT Contact.LastName, LastName FROM Contact',
    'SELECT Id, (SELECT LastName, LastName FROM Contacts) FROM Account',
    'SELECT a.Id FROM Account a, Contact c',
    'SELECT Id FROM Account, Contact',
    'SELECT Id FROM Account where',
    'SELECT Id FROM Account a WHERE',
    'SELECT Contact.Name FROM Account a'
}) {
    try {
        List<SObject> found = Database.query(q);
        System.debug(q + ' => ok ' + found.size());
    } catch (Exception e) {
        System.debug(q + ' => ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
