// Going over the heap limit ends the transaction: the exception cannot be caught, finally does not run and what was saved is gone.
insert new Account(Name = 'Saved before the heap limit');
List<String> held = new List<String>();
String tenth = 'abcdefghij'.repeat(10000);
try {
    for (Integer i = 0; i < 600; i++) {
        held.add(tenth + i);
    }
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName());
} finally {
    System.debug('finally');
}
// next transaction
System.debug('left: ' + [SELECT COUNT() FROM Account WHERE Name = 'Saved before the heap limit']);
