// COUNT() with ORDER BY, and an aggregate ORDER BY, in a SOQL for loop and in a plain query: one a transaction (spec #418).
System.debug('loop SELECT COUNT() FROM Account ORDER BY COUNT(Id)');
try {
    for (SObject r : Database.query('SELECT COUNT() FROM Account ORDER BY COUNT(Id)')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('query SELECT COUNT() FROM Account ORDER BY COUNT(Id)');
try {
    Object rows = Database.query('SELECT COUNT() FROM Account ORDER BY COUNT(Id)');
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('countQuery SELECT COUNT() FROM Account ORDER BY COUNT(Id)');
try {
    Integer n = Database.countQuery('SELECT COUNT() FROM Account ORDER BY COUNT(Id)');
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('loop SELECT Id FROM Account ORDER BY COUNT()');
try {
    for (SObject r : Database.query('SELECT Id FROM Account ORDER BY COUNT()')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('query SELECT Id FROM Account ORDER BY COUNT()');
try {
    Object rows = Database.query('SELECT Id FROM Account ORDER BY COUNT()');
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('countQuery SELECT Id FROM Account ORDER BY COUNT()');
try {
    Integer n = Database.countQuery('SELECT Id FROM Account ORDER BY COUNT()');
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('loop SELECT COUNT() FROM Account ORDER BY Name');
try {
    for (SObject r : Database.query('SELECT COUNT() FROM Account ORDER BY Name')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('query SELECT COUNT() FROM Account ORDER BY Name');
try {
    Object rows = Database.query('SELECT COUNT() FROM Account ORDER BY Name');
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('countQuery SELECT COUNT() FROM Account ORDER BY Name');
try {
    Integer n = Database.countQuery('SELECT COUNT() FROM Account ORDER BY Name');
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('loop SELECT Id FROM Account ORDER BY MAX(Name)');
try {
    for (SObject r : Database.query('SELECT Id FROM Account ORDER BY MAX(Name)')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('query SELECT Id FROM Account ORDER BY MAX(Name)');
try {
    Object rows = Database.query('SELECT Id FROM Account ORDER BY MAX(Name)');
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
