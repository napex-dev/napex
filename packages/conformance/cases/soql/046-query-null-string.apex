String q = null;
try {
    Database.query(q);
} catch (Exception e) {
    System.debug(e.getTypeName() + ' / ' + e.getMessage());
}
try {
    Database.queryWithBinds('SELECT Name FROM Account', null, AccessLevel.USER_MODE);
    System.debug('null binds ok');
} catch (Exception e) {
    System.debug(e.getTypeName() + ' / ' + e.getMessage());
}
