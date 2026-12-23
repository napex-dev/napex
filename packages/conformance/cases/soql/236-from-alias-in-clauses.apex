// An alias after the object in FROM qualifies fields in SELECT, WHERE and ORDER BY, also through a parent path; inline and in Database.query.
Account acc = new Account(Name = 'Sb_al acc', Industry = 'Energy');
insert acc;
insert new List<Contact>{
    new Contact(LastName = 'Sb_al b', AccountId = acc.Id),
    new Contact(LastName = 'Sb_al a', AccountId = acc.Id),
    new Contact(LastName = 'Sb_al c')
};
List<Account> rows = [SELECT a.Id, a.Name, Industry FROM Account a WHERE a.Name = 'Sb_al acc' ORDER BY a.Name];
System.debug(rows.size() + ' ' + rows[0].Name + ' ' + rows[0].Industry + ' ' + (rows[0].Id == acc.Id));
System.debug(String.valueOf(rows[0]).replace(acc.Id, 'ID'));
System.debug([SELECT A.name FROM Account a WHERE a.NAME = 'Sb_al acc'].size());
System.debug([SELECT Account.Name, a.Industry FROM Account a WHERE Account.Name = 'Sb_al acc'].size());
for (Contact c : [SELECT c.LastName, c.Account.Name FROM Contact c WHERE c.LastName LIKE 'Sb_al%' ORDER BY c.Account.Name NULLS LAST, c.LastName]) {
    System.debug(c.LastName + ' ' + c.Account?.Name);
}
for (Contact c : [SELECT LastName, Account.Name FROM Contact c WHERE c.Account.Name = 'Sb_al acc' ORDER BY Account.Name, c.LastName DESC]) {
    System.debug(c.LastName + ' ' + c.Account.Name);
}
System.debug([SELECT COUNT() FROM Contact c WHERE c.LastName LIKE 'Sb_al%']);
// An alias that is also the name of a relationship, of a field, or of the object.
for (Contact account : [SELECT account.LastName, account.Account.Name FROM Contact account WHERE account.LastName = 'Sb_al a']) {
    System.debug('lookup name ' + account.LastName + ' ' + account.Account.Name);
}
System.debug([SELECT name.Name FROM Account name WHERE name.Name = 'Sb_al acc'].size());
System.debug([SELECT Account.Name FROM Account Account WHERE Account.Name = 'Sb_al acc'].size());
String n = 'Sb_al acc';
for (String q : new List<String>{
    'SELECT a.Name FROM Account a WHERE a.Name = :n ORDER BY a.Name',
    'select A.Name from Account a where a.Name = :n',
    'SELECT Name FROM Account a WHERE Name = :n LIMIT 1',
    'SELECT Id FROM Contact c WHERE c.Account.Name = :n',
    'SELECT account.Name FROM Contact account WHERE account.LastName = \'Sb_al a\'',
    'SELECT account.Account.Name FROM Contact account WHERE account.LastName = \'Sb_al a\''
}) {
    try {
        List<SObject> found = Database.query(q);
        System.debug(found.size() + ' ' + String.valueOf(found[0]).replaceAll('[a-zA-Z0-9]{18}', 'ID'));
    } catch (Exception e) {
        System.debug(e.getTypeName() + ': ' + e.getMessage());
    }
}
