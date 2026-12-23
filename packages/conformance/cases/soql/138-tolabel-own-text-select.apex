insert new Account(Name = 'Lbl Own', Phone = '555');
try {
    List<Account> r = Database.query('SELECT Name, toLabel(Name) FROM Account');
    System.debug('select text ' + r.size());
} catch (Exception e) {
    System.debug('select text ' + e.getTypeName() + ' ' + e.getMessage());
}
try {
    List<Account> r = Database.query('SELECT toLabel(Phone) FROM Account');
    System.debug('select phone ' + r[0].Phone);
} catch (Exception e) {
    System.debug('select phone ' + e.getTypeName() + ' ' + e.getMessage());
}
try {
    List<Account> r = Database.query('SELECT toLabel(Id) FROM Account');
    System.debug('select id ' + (r[0].Id != null));
} catch (Exception e) {
    System.debug('select id ' + e.getTypeName() + ' ' + e.getMessage());
}
try {
    List<Account> r = Database.query('SELECT toLabel(NumberOfEmployees) FROM Account');
    System.debug('select number ' + r[0].NumberOfEmployees);
} catch (Exception e) {
    System.debug('select number ' + e.getTypeName() + ' ' + e.getMessage());
}
