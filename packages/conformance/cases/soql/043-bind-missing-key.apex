try {
    Database.queryWithBinds('SELECT Name FROM Account WHERE Name = :nm', new Map<String, Object>{ 'other' => 'x' }, AccessLevel.USER_MODE);
} catch (Exception e) {
    System.debug(e.getTypeName() + ' / ' + e.getMessage());
}
try {
    Database.queryWithBinds('SELECT Name FROM Account WHERE Name = :nm', new Map<String, Object>(), AccessLevel.USER_MODE);
} catch (Exception e) {
    System.debug(e.getTypeName() + ' / ' + e.getMessage());
}
try {
    Database.query('SELECT Name FROM Account WHERE Name = :nm');
} catch (Exception e) {
    System.debug(e.getTypeName() + ' / ' + e.getMessage());
}
