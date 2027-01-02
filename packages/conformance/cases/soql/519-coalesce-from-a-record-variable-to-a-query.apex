// ?? from a variable to a query: a record variable null or set, an Object one, and a query on both sides finding nothing.
String none = 'Sb345 none';
String one = 'Sb345 one';
String two = 'Sb345 two';
void show(String label, Exception e) { System.debug(label + ' ! ' + e.getTypeName() + ': ' + e.getMessage()); }
Savepoint sp = Database.setSavepoint();
insert new List<Account>{ new Account(Name = one), new Account(Name = two), new Account(Name = two) };
Account missing;
SObject missingRecord;
Object missingObject;
Account held = new Account(Name = 'held');
for (String n : new List<String>{ none, one, two }) {
    String text = 'SELECT Name FROM Account WHERE Name = \'' + n + '\'';
    System.debug('== ' + n);
    try { Account a = missing ?? [SELECT Name FROM Account WHERE Name = :n]; System.debug('brackets ' + (a == null ? 'null' : a.Name)); } catch (Exception e) { show('brackets', e); }
    try { Account a = missing ?? Database.query(text); System.debug('dynamic ' + (a == null ? 'null' : a.Name)); } catch (Exception e) { show('dynamic', e); }
    try { SObject a = missingRecord ?? [SELECT Name FROM Account WHERE Name = :n]; System.debug('sobject ' + (a == null ? 'null' : (String) a.get('Name'))); } catch (Exception e) { show('sobject', e); }
    try { Object a = missingObject ?? [SELECT Name FROM Account WHERE Name = :n]; System.debug('object ' + (a instanceof List<Account>) + ' ' + ((List<Account>) a).size()); } catch (Exception e) { show('object', e); }
    try { Account a = held ?? [SELECT Name FROM Account WHERE Name = :n]; System.debug('held ' + a.Name); } catch (Exception e) { show('held', e); }
    try { Account a = [SELECT Name FROM Account WHERE Name = :n] ?? [SELECT Name FROM Account WHERE Name = :none]; System.debug('both ' + (a == null ? 'null' : a.Name)); } catch (Exception e) { show('both', e); }
}
Database.rollback(sp);
