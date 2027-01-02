// What each way of holding ?? between a query and an Iterable gives at run time, beside soql/585, and a list variable for contrast (spec #418).
String one = 'Sb586 one';
String none = 'Sb586 none';
String two = 'Sb586 two';
Savepoint sp = Database.setSavepoint();
insert new List<Account>{ new Account(Name = one), new Account(Name = two), new Account(Name = two) };
Iterable<Account> held = new List<Account>{ new Account(Name = 'held') };
Iterable<SObject> heldRows = new List<SObject>{ new Account(Name = 'held') };
Iterable<Object> heldObjects = new List<Object>{ new Account(Name = 'held') };
Iterable<Account> absent;
for (String n : new List<String>{ none, one, two }) {
    System.debug('== ' + n);
    List<Account> rows = [SELECT Name FROM Account WHERE Name = :n];
    try { Iterable<Account> i = [SELECT Name FROM Account WHERE Name = :n] ?? held; System.debug('account right iterable ' + String.valueOf(i)); } catch (Exception x) { System.debug('account right iterable ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Object o = [SELECT Name FROM Account WHERE Name = :n] ?? held; System.debug('account right object ' + String.valueOf(o)); } catch (Exception x) { System.debug('account right object ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug([SELECT Name FROM Account WHERE Name = :n] ?? held); } catch (Exception x) { System.debug('account right debug ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Integer c = 0; for (Account a : [SELECT Name FROM Account WHERE Name = :n] ?? held) c++; System.debug('account right loop ' + c); } catch (Exception x) { System.debug('account right loop ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug('account right iterator ' + ([SELECT Name FROM Account WHERE Name = :n] ?? held).iterator().hasNext()); } catch (Exception x) { System.debug('account right iterator ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Iterable<Account> i = [SELECT Name FROM Account WHERE Name = :n] ?? absent; System.debug('account right null iterable ' + String.valueOf(i)); } catch (Exception x) { System.debug('account right null iterable ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Object o = [SELECT Name FROM Account WHERE Name = :n] ?? absent; System.debug('account right null object ' + String.valueOf(o)); } catch (Exception x) { System.debug('account right null object ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug([SELECT Name FROM Account WHERE Name = :n] ?? absent); } catch (Exception x) { System.debug('account right null debug ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Integer c = 0; for (Account a : [SELECT Name FROM Account WHERE Name = :n] ?? absent) c++; System.debug('account right null loop ' + c); } catch (Exception x) { System.debug('account right null loop ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug('account right null iterator ' + ([SELECT Name FROM Account WHERE Name = :n] ?? absent).iterator().hasNext()); } catch (Exception x) { System.debug('account right null iterator ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Iterable<Account> i = held ?? [SELECT Name FROM Account WHERE Name = :n]; System.debug('account left iterable ' + String.valueOf(i)); } catch (Exception x) { System.debug('account left iterable ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Object o = held ?? [SELECT Name FROM Account WHERE Name = :n]; System.debug('account left object ' + String.valueOf(o)); } catch (Exception x) { System.debug('account left object ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug(held ?? [SELECT Name FROM Account WHERE Name = :n]); } catch (Exception x) { System.debug('account left debug ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Integer c = 0; for (Account a : held ?? [SELECT Name FROM Account WHERE Name = :n]) c++; System.debug('account left loop ' + c); } catch (Exception x) { System.debug('account left loop ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug('account left iterator ' + (held ?? [SELECT Name FROM Account WHERE Name = :n]).iterator().hasNext()); } catch (Exception x) { System.debug('account left iterator ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Iterable<Account> i = absent ?? [SELECT Name FROM Account WHERE Name = :n]; System.debug('account left null iterable ' + String.valueOf(i)); } catch (Exception x) { System.debug('account left null iterable ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Object o = absent ?? [SELECT Name FROM Account WHERE Name = :n]; System.debug('account left null object ' + String.valueOf(o)); } catch (Exception x) { System.debug('account left null object ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug(absent ?? [SELECT Name FROM Account WHERE Name = :n]); } catch (Exception x) { System.debug('account left null debug ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Integer c = 0; for (Account a : absent ?? [SELECT Name FROM Account WHERE Name = :n]) c++; System.debug('account left null loop ' + c); } catch (Exception x) { System.debug('account left null loop ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug('account left null iterator ' + (absent ?? [SELECT Name FROM Account WHERE Name = :n]).iterator().hasNext()); } catch (Exception x) { System.debug('account left null iterator ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Iterable<Object> i = [SELECT Name FROM Account WHERE Name = :n] ?? heldObjects; System.debug('object right iterable ' + String.valueOf(i)); } catch (Exception x) { System.debug('object right iterable ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Object o = [SELECT Name FROM Account WHERE Name = :n] ?? heldObjects; System.debug('object right object ' + String.valueOf(o)); } catch (Exception x) { System.debug('object right object ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug([SELECT Name FROM Account WHERE Name = :n] ?? heldObjects); } catch (Exception x) { System.debug('object right debug ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Integer c = 0; for (Object a : [SELECT Name FROM Account WHERE Name = :n] ?? heldObjects) c++; System.debug('object right loop ' + c); } catch (Exception x) { System.debug('object right loop ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug('object right iterator ' + ([SELECT Name FROM Account WHERE Name = :n] ?? heldObjects).iterator().hasNext()); } catch (Exception x) { System.debug('object right iterator ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Iterable<SObject> i = Database.query('SELECT Name FROM Account WHERE Name = :n') ?? heldRows; System.debug('sobject dynamic iterable ' + String.valueOf(i)); } catch (Exception x) { System.debug('sobject dynamic iterable ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Object o = Database.query('SELECT Name FROM Account WHERE Name = :n') ?? heldRows; System.debug('sobject dynamic object ' + String.valueOf(o)); } catch (Exception x) { System.debug('sobject dynamic object ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug(Database.query('SELECT Name FROM Account WHERE Name = :n') ?? heldRows); } catch (Exception x) { System.debug('sobject dynamic debug ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Integer c = 0; for (SObject a : Database.query('SELECT Name FROM Account WHERE Name = :n') ?? heldRows) c++; System.debug('sobject dynamic loop ' + c); } catch (Exception x) { System.debug('sobject dynamic loop ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug('sobject dynamic iterator ' + (Database.query('SELECT Name FROM Account WHERE Name = :n') ?? heldRows).iterator().hasNext()); } catch (Exception x) { System.debug('sobject dynamic iterator ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Iterable<Account> i = rows ?? held; System.debug('variable rows iterable ' + String.valueOf(i)); } catch (Exception x) { System.debug('variable rows iterable ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Object o = rows ?? held; System.debug('variable rows object ' + String.valueOf(o)); } catch (Exception x) { System.debug('variable rows object ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug(rows ?? held); } catch (Exception x) { System.debug('variable rows debug ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { Integer c = 0; for (Account a : rows ?? held) c++; System.debug('variable rows loop ' + c); } catch (Exception x) { System.debug('variable rows loop ! ' + x.getTypeName() + ': ' + x.getMessage()); }
    try { System.debug('variable rows iterator ' + (rows ?? held).iterator().hasNext()); } catch (Exception x) { System.debug('variable rows iterator ! ' + x.getTypeName() + ': ' + x.getMessage()); }
}
Database.rollback(sp);
