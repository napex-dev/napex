insert new Account(Name = 'Agg Un A', NumberOfEmployees = 10, Industry = 'Energy');
try {
    Database.query('SELECT Industry, Name, COUNT(Id) FROM Account WHERE Name = \'Agg Un A\' GROUP BY Industry');
    System.debug('no error');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ' / ' + e.getMessage());
} finally {
    System.debug('finally');
}
System.debug('after');
