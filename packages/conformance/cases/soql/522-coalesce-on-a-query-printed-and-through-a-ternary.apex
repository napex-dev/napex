// What System.debug prints for a query ?? a record, and a ternary of a query ?? a record assigned to a record.
String none = 'Sb345 none';
String one = 'Sb345 one';
String two = 'Sb345 two';
void show(String label, Exception e) { System.debug(label + ' ! ' + e.getTypeName() + ': ' + e.getMessage()); }
Savepoint sp = Database.setSavepoint();
insert new List<Account>{ new Account(Name = one), new Account(Name = two), new Account(Name = two) };
Boolean cond = none != null;
for (String n : new List<String>{ none, one, two }) {
    String text = 'SELECT Name FROM Account WHERE Name = \'' + n + '\'';
    System.debug('== ' + n);
    try { System.debug([SELECT Name FROM Account WHERE Name = :n] ?? new Account(Name = 'x')); } catch (Exception e) { show('printed', e); }
    try { System.debug(Database.query(text) ?? new Account(Name = 'x')); } catch (Exception e) { show('printed dynamic', e); }
    try { Account a = (cond ? [SELECT Name FROM Account WHERE Name = :n] : null) ?? new Account(Name = 'x'); System.debug('ternary ' + (a == null ? 'null' : a.Name)); } catch (Exception e) { show('ternary', e); }
}
Database.rollback(sp);
