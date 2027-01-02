// A for loop over Database.query whose variable is a record or a list of another object than the query's, with and without rows, and over a count.
Account a = new Account(Name = 'Sbp');
insert a;
insert new Contact(LastName = 'Sbp', AccountId = a.Id);
// next transaction
try {
    for (List<Contact> page : Database.query('SELECT Id FROM Account')) System.debug('list ' + page.size());
    System.debug('looped');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
try {
    for (List<Contact> page : Database.query('SELECT Id FROM Account WHERE Name = \'none\'')) System.debug('list ' + page.size());
    System.debug('looped');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
try {
    for (Contact c : Database.query('SELECT Id FROM Account')) System.debug('record ' + c);
    System.debug('looped');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
try {
    for (Contact c : Database.query('SELECT Id FROM Account WHERE Name = \'none\'')) System.debug('record ' + c);
    System.debug('looped');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
try {
    for (List<Account> page : Database.query('SELECT COUNT(Id) n FROM Account')) System.debug('list ' + page.size());
    System.debug('looped');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
try {
    for (List<AggregateResult> page : Database.query('SELECT Id FROM Account')) System.debug('list ' + page.size());
    System.debug('looped');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
try {
    for (List<Account> page : Database.query('SELECT COUNT() FROM Account')) System.debug('list ' + page);
    System.debug('looped');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
try {
    for (Account a : Database.query('SELECT COUNT() FROM Account')) System.debug('record ' + a);
    System.debug('looped');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
Account queried = [SELECT (SELECT Id FROM Contacts) FROM Account WHERE Name = 'Sbp'];
try {
    for (List<Case> page : queried.getSObjects('Contacts')) System.debug('children ' + page.size());
    System.debug('looped');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
Account queried = [SELECT (SELECT Id FROM Contacts) FROM Account WHERE Name = 'Sbp'];
try {
    for (Case c : queried.getSObjects('Contacts')) System.debug('child ' + c);
    System.debug('looped');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
delete [SELECT Id FROM Account WHERE Name = 'Sbp'];
