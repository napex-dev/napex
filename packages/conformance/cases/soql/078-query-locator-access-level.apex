insert new List<Account>{ new Account(Name = 'L1'), new Account(Name = 'L2') };
Database.QueryLocator a = Database.getQueryLocator('SELECT Name FROM Account ORDER BY Name', AccessLevel.USER_MODE);
System.debug('a=' + a.getQuery());
Database.QueryLocator b = Database.getQueryLocatorWithBinds('SELECT Name FROM Account WHERE Name = :n', new Map<String, Object>{ 'n' => 'L2' }, AccessLevel.USER_MODE);
System.debug('b=' + b.getQuery());
try {
    Database.QueryLocator c = Database.getQueryLocatorWithBinds('SELECT Name FROM Account WHERE Name = :n', new Map<String, Object>{ 'N' => 'L2' }, AccessLevel.USER_MODE);
    System.debug('c=' + c.getQuery());
} catch (Exception e) {
    System.debug(e.getTypeName() + ' ' + e.getMessage());
}
Database.QueryLocator d = Database.getQueryLocatorWithBinds('SELECT Name FROM Account', new Map<String, Object>(), AccessLevel.USER_MODE);
System.debug('d=' + d.getQuery());
try {
    Database.getQueryLocatorWithBinds('SELECT Name FROM Account WHERE Name = :n', new Map<String, Object>{ 'x' => 'L2' }, AccessLevel.USER_MODE);
} catch (Exception e) {
    System.debug(e.getTypeName() + ' ' + e.getMessage());
}
try {
    Database.getQueryLocatorWithBinds('SELECT Name FROM Account', null, AccessLevel.USER_MODE);
} catch (Exception e) {
    System.debug(e.getTypeName() + ' ' + e.getMessage());
}
try {
    Database.getQueryLocatorWithBinds((String) null, new Map<String, Object>(), AccessLevel.USER_MODE);
} catch (Exception e) {
    System.debug(e.getTypeName() + ' ' + e.getMessage());
}
try {
    Database.getQueryLocator((String) null, AccessLevel.USER_MODE);
} catch (Exception e) {
    System.debug(e.getTypeName() + ' ' + e.getMessage());
}
try {
    Database.getQueryLocator('SELECT Bogus FROM Account', AccessLevel.USER_MODE);
} catch (Exception e) {
    System.debug(e.getTypeName() + ' ' + e.getMessage());
}
try {
    Database.getQueryLocatorWithBinds('SELECT Bogus FROM Account', new Map<String, Object>(), AccessLevel.USER_MODE);
} catch (Exception e) {
    System.debug(e.getTypeName() + ' ' + e.getMessage());
}
