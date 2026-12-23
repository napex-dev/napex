try {
    List<RecordType> rows = Database.query('SELECT Name, (SELECT Value FROM Localization) FROM RecordType WHERE SobjectType = \'Account\'');
    System.debug('rows ' + rows.size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
