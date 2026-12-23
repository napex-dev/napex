// A for loop over a null list: the child records getSObjects gives when there are none, a method's null and a variable's.
insert new Account(Name = 'Sb_NoKids');
Account a = [SELECT Name, (SELECT Id FROM Contacts) FROM Account WHERE Name = 'Sb_NoKids'];
System.debug('getSObjects ' + (a.getSObjects('Contacts') == null));
try {
    for (SObject s : a.getSObjects('Contacts')) System.debug('row');
    System.debug('1 looped');
} catch (Exception e) {
    System.debug('1 ' + e.getTypeName() + ': ' + e.getMessage());
}
try {
    List<SObject> kids = a.getSObjects('Contacts');
    for (SObject s : kids) System.debug('row');
    System.debug('2 looped');
} catch (Exception e) {
    System.debug('2 ' + e.getTypeName() + ': ' + e.getMessage());
}
try {
    List<Contact> none;
    for (Contact c : none) System.debug('row');
    System.debug('3 looped');
} catch (Exception e) {
    System.debug('3 ' + e.getTypeName() + ': ' + e.getMessage());
}
try {
    List<String> names = null;
    for (String s : names) System.debug('row');
    System.debug('4 looped');
} catch (Exception e) {
    System.debug('4 ' + e.getTypeName() + ': ' + e.getMessage());
}
try {
    Map<String, List<SObject>> byName = new Map<String, List<SObject>>();
    for (SObject s : byName.get('x')) System.debug('row');
    System.debug('5 looped');
} catch (Exception e) {
    System.debug('5 ' + e.getTypeName() + ': ' + e.getMessage());
}
delete [SELECT Id FROM Account WHERE Name = 'Sb_NoKids'];
