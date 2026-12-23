insert new Account(Name = 'Lbl Own', Phone = '555');
try {
    System.debug('where text ' + Database.query('SELECT Id FROM Account WHERE toLabel(Phone) = \'555\'').size());
} catch (Exception e) {
    System.debug('where text ' + e.getTypeName() + ' ' + e.getMessage());
}
try {
    System.debug('where text miss ' + Database.query('SELECT Id FROM Account WHERE toLabel(Phone) = \'556\'').size());
} catch (Exception e) {
    System.debug('where text miss ' + e.getTypeName() + ' ' + e.getMessage());
}
try {
    System.debug('where in ' + Database.query('SELECT Id FROM Account WHERE toLabel(Phone) IN (\'555\', \'1\')').size());
} catch (Exception e) {
    System.debug('where in ' + e.getTypeName() + ' ' + e.getMessage());
}
try {
    System.debug('order by ' + Database.query('SELECT Id FROM Account ORDER BY toLabel(Phone)').size());
} catch (Exception e) {
    System.debug('order by ' + e.getTypeName() + ' ' + e.getMessage());
}
