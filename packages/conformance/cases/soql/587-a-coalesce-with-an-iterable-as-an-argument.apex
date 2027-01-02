// Where ?? between a query and an Iterable is handed on as an argument, beside soql/585 and 586 (spec #418).
String one = 'Sb587 one';
String none = 'Sb587 none';
Savepoint sp = Database.setSavepoint();
insert new Account(Name = one);
String asObject(Object o) { return 'taken'; }
String asAccounts(Iterable<Account> o) { return 'taken'; }
String asObjects(Iterable<Object> o) { return 'taken'; }
Iterable<Account> held = new List<Account>{ new Account(Name = 'held') };
Iterable<Object> heldObjects = new List<Object>{ new Account(Name = 'held') };
Iterable<Account> absent;
List<Object> bag = new List<Object>();
for (String n : new List<String>{ none, one }) {
    System.debug('== ' + n);
    List<Account> rows = [SELECT Name FROM Account WHERE Name = :n];
    try { System.debug('right Object ' + asObject([SELECT Name FROM Account WHERE Name = :n] ?? held)); } catch (Exception x) { System.debug('right Object ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug('right Iterable ' + asAccounts([SELECT Name FROM Account WHERE Name = :n] ?? held)); } catch (Exception x) { System.debug('right Iterable ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug('right valueOf ' + String.valueOf([SELECT Name FROM Account WHERE Name = :n] ?? held)); } catch (Exception x) { System.debug('right valueOf ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { bag.add([SELECT Name FROM Account WHERE Name = :n] ?? held); System.debug('right List add ok'); } catch (Exception x) { System.debug('right List add ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Object o = ((Object) ([SELECT Name FROM Account WHERE Name = :n] ?? held)); System.debug('right cast ok'); } catch (Exception x) { System.debug('right cast ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug('left Object ' + asObject(held ?? [SELECT Name FROM Account WHERE Name = :n])); } catch (Exception x) { System.debug('left Object ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug('left Iterable ' + asAccounts(held ?? [SELECT Name FROM Account WHERE Name = :n])); } catch (Exception x) { System.debug('left Iterable ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug('left valueOf ' + String.valueOf(held ?? [SELECT Name FROM Account WHERE Name = :n])); } catch (Exception x) { System.debug('left valueOf ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { bag.add(held ?? [SELECT Name FROM Account WHERE Name = :n]); System.debug('left List add ok'); } catch (Exception x) { System.debug('left List add ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Object o = ((Object) (held ?? [SELECT Name FROM Account WHERE Name = :n])); System.debug('left cast ok'); } catch (Exception x) { System.debug('left cast ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug('left null Object ' + asObject(absent ?? [SELECT Name FROM Account WHERE Name = :n])); } catch (Exception x) { System.debug('left null Object ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug('left null Iterable ' + asAccounts(absent ?? [SELECT Name FROM Account WHERE Name = :n])); } catch (Exception x) { System.debug('left null Iterable ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug('left null valueOf ' + String.valueOf(absent ?? [SELECT Name FROM Account WHERE Name = :n])); } catch (Exception x) { System.debug('left null valueOf ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { bag.add(absent ?? [SELECT Name FROM Account WHERE Name = :n]); System.debug('left null List add ok'); } catch (Exception x) { System.debug('left null List add ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Object o = ((Object) (absent ?? [SELECT Name FROM Account WHERE Name = :n])); System.debug('left null cast ok'); } catch (Exception x) { System.debug('left null cast ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug('object right Object ' + asObject([SELECT Name FROM Account WHERE Name = :n] ?? heldObjects)); } catch (Exception x) { System.debug('object right Object ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug('object right Iterable ' + asObjects([SELECT Name FROM Account WHERE Name = :n] ?? heldObjects)); } catch (Exception x) { System.debug('object right Iterable ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug('object right valueOf ' + String.valueOf([SELECT Name FROM Account WHERE Name = :n] ?? heldObjects)); } catch (Exception x) { System.debug('object right valueOf ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { bag.add([SELECT Name FROM Account WHERE Name = :n] ?? heldObjects); System.debug('object right List add ok'); } catch (Exception x) { System.debug('object right List add ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Object o = ((Object) ([SELECT Name FROM Account WHERE Name = :n] ?? heldObjects)); System.debug('object right cast ok'); } catch (Exception x) { System.debug('object right cast ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug('variable rows Object ' + asObject(rows ?? held)); } catch (Exception x) { System.debug('variable rows Object ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug('variable rows Iterable ' + asAccounts(rows ?? held)); } catch (Exception x) { System.debug('variable rows Iterable ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug('variable rows valueOf ' + String.valueOf(rows ?? held)); } catch (Exception x) { System.debug('variable rows valueOf ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { bag.add(rows ?? held); System.debug('variable rows List add ok'); } catch (Exception x) { System.debug('variable rows List add ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Object o = ((Object) (rows ?? held)); System.debug('variable rows cast ok'); } catch (Exception x) { System.debug('variable rows cast ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug('no coalesce Object ' + asObject(held)); } catch (Exception x) { System.debug('no coalesce Object ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug('no coalesce Iterable ' + asAccounts(held)); } catch (Exception x) { System.debug('no coalesce Iterable ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug('no coalesce valueOf ' + String.valueOf(held)); } catch (Exception x) { System.debug('no coalesce valueOf ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { bag.add(held); System.debug('no coalesce List add ok'); } catch (Exception x) { System.debug('no coalesce List add ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Object o = ((Object) (held)); System.debug('no coalesce cast ok'); } catch (Exception x) { System.debug('no coalesce cast ! ' + x.getTypeName() + ': ' + x.getMessage()); }
}
Database.rollback(sp);
