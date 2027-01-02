// How the refusals of an aggregate in ORDER BY and of a duplicate grouping spell their fields, in a SOQL for loop over Database.query: one query a transaction (spec #418).
System.debug('SELECT Id FROM Account ORDER BY max(name)');
try {
    for (SObject r : Database.query('SELECT Id FROM Account ORDER BY max(name)')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('SELECT Id FROM Account ORDER BY MAX(Parent.Name)');
try {
    for (SObject r : Database.query('SELECT Id FROM Account ORDER BY MAX(Parent.Name)')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('SELECT Id FROM Contact ORDER BY max(account.name)');
try {
    for (SObject r : Database.query('SELECT Id FROM Contact ORDER BY max(account.name)')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('SELECT Id FROM Account ORDER BY count_distinct(Industry)');
try {
    for (SObject r : Database.query('SELECT Id FROM Account ORDER BY count_distinct(Industry)')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('SELECT Id FROM Account ORDER BY count(id) DESC');
try {
    for (SObject r : Database.query('SELECT Id FROM Account ORDER BY count(id) DESC')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('SELECT COUNT(Id) n FROM Account GROUP BY industry, Industry');
try {
    for (SObject r : Database.query('SELECT COUNT(Id) n FROM Account GROUP BY industry, Industry')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('SELECT COUNT(Id) n FROM Account GROUP BY Industry, industry');
try {
    for (SObject r : Database.query('SELECT COUNT(Id) n FROM Account GROUP BY Industry, industry')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('SELECT COUNT(Id) n FROM Contact GROUP BY Account.Name, account.name');
try {
    for (SObject r : Database.query('SELECT COUNT(Id) n FROM Contact GROUP BY Account.Name, account.name')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('SELECT COUNT(Id) n FROM Contact GROUP BY account.name, ACCOUNT.NAME');
try {
    for (SObject r : Database.query('SELECT COUNT(Id) n FROM Contact GROUP BY account.name, ACCOUNT.NAME')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('SELECT COUNT(Id) n FROM Account GROUP BY ROLLUP(Industry, Industry)');
try {
    for (SObject r : Database.query('SELECT COUNT(Id) n FROM Account GROUP BY ROLLUP(Industry, Industry)')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('SELECT Name, COUNT(Id) n FROM Account GROUP BY Industry, Industry');
try {
    for (SObject r : Database.query('SELECT Name, COUNT(Id) n FROM Account GROUP BY Industry, Industry')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
