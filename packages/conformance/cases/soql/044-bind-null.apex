insert new Account(Name = 'Dyn A');
Map<String, Object> binds = new Map<String, Object>{ 'v' => null };
System.debug(Database.queryWithBinds('SELECT Name FROM Account WHERE Industry = :v AND Name = \'Dyn A\'', binds, AccessLevel.USER_MODE).size());
Map<String, Object> inNull = new Map<String, Object>{ 'v' => null };
try {
    System.debug(Database.queryWithBinds('SELECT Name FROM Account WHERE Name IN :v', inNull, AccessLevel.USER_MODE).size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ' / ' + e.getMessage());
}
