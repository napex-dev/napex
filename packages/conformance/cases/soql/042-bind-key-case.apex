insert new Account(Name = 'Dyn A');
try {
    System.debug(Database.queryWithBinds('SELECT Name FROM Account WHERE Name = :nm', new Map<String, Object>{ 'NM' => 'Dyn A' }, AccessLevel.USER_MODE).size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ' / ' + e.getMessage());
}
try {
    System.debug(Database.queryWithBinds('SELECT Name FROM Account WHERE Name = :NM', new Map<String, Object>{ 'nm' => 'Dyn A' }, AccessLevel.USER_MODE).size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ' / ' + e.getMessage());
}
