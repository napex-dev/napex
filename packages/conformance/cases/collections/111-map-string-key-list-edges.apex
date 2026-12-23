// new Map<String, SObject>(List) with a record without an Id, a null row, a duplicate Id and rows of two object types.
Account a1 = new Account(Name = 'Mse One');
Contact c1 = new Contact(LastName = 'Mse Two');
insert a1;
insert c1;
try {
    Map<String, SObject> m = new Map<String, SObject>(new List<SObject>{ a1, new Account(Name = 'Mse NoId') });
    System.debug('noid size ' + m.size());
} catch (Exception e) { System.debug('noid: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    Map<String, SObject> m = new Map<String, SObject>(new List<SObject>{ new Account(Name = 'Mse NoId') });
    System.debug('only noid size ' + m.size() + ' keys ' + m.keySet() + ' containsKey(null) ' + m.containsKey(null));
} catch (Exception e) { System.debug('only noid: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    Map<String, SObject> m = new Map<String, SObject>(new List<SObject>{ null });
    System.debug('null row size ' + m.size());
} catch (Exception e) { System.debug('null row: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    Map<String, SObject> m = new Map<String, SObject>(new List<SObject>{ a1, new Account(Id = a1.Id, Name = 'Mse Dup') });
    System.debug('dup size ' + m.size() + ' ' + m.get(String.valueOf(a1.Id)).get('Name'));
} catch (Exception e) { System.debug('dup: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    Map<String, SObject> m = new Map<String, SObject>(new List<SObject>{ a1, c1 });
    System.debug('mixed size ' + m.size() + ' ' + m.get(String.valueOf(c1.Id)).getSObjectType());
} catch (Exception e) { System.debug('mixed: ' + e.getTypeName() + ': ' + e.getMessage()); }
delete a1;
delete c1;
