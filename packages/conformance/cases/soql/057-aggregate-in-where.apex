insert new Account(Name = 'Agg Un A', NumberOfEmployees = 10, Industry = 'Energy');
try {
    Database.query('SELECT COUNT(Id) FROM Account WHERE COUNT(Id) > 1');
    System.debug('no error');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ' / ' + e.getMessage());
} finally {
    System.debug('finally');
}
System.debug('after');
